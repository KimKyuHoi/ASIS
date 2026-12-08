import AVFoundation
import CoreMedia
import Foundation
import ScreenCaptureKit

// asis-sysaudio
// 시스템 오디오(다른 앱이 재생하는 소리)를 ScreenCaptureKit 으로 받아 .m4a(AAC) 로 기록하는 헬퍼.
//
// 왜 별도 Swift 바이너리인가:
//   ffmpeg avfoundation 은 입력 장치(마이크)만 열 수 있고 시스템 출력은 못 잡는다.
//   macOS 13+ 의 SCStreamConfiguration.capturesAudio 가 가상 오디오 드라이버 없이 시스템
//   오디오를 주는 공식 경로다. asis-clickmon 과 같은 "빌드 시 컴파일해 번들에 포함" 패턴.
//
// 사용: asis-sysaudio <output.m4a>
//
// 프로토콜(stdout, 한 줄 = 한 이벤트):
//   READY                        — 캡처 시작 성공
//   FIRST <hostSeconds> <wallMs> — 첫 오디오 샘플의 PTS(호스트 클럭 초)와 그에 대응하는 벽시계(ms)
//   DONE                         — 파일 마무리 완료 (직후 exit 0)
// 프로토콜(stderr):
//   error <message>              — 비정상 (직후 exit != 0)
//
// 정지: stdin 'q', stdin EOF(부모 사망 — 고아 방지), SIGINT, SIGTERM 모두 같은 정상 마무리.
// 종료 코드: 0 = 파일 기록됨, 2 = 시작 실패, 3 = 샘플을 하나도 못 받음(파일 없음), 4 = 마무리 실패.

setbuf(stdout, nil)

func emit(_ line: String) {
  FileHandle.standardOutput.write(Data((line + "\n").utf8))
}

func fail(_ message: String, code: Int32) -> Never {
  FileHandle.standardError.write(Data("error \(message)\n".utf8))
  exit(code)
}

guard CommandLine.arguments.count == 2 else {
  fail("usage: asis-sysaudio <output.m4a>", code: 2)
}
let outputURL = URL(fileURLWithPath: CommandLine.arguments[1])

// 상태는 queue 에서만 바꾼다(stream 대입 제외 — start 완료 뒤에만 읽힌다).
final class AudioRecorder: NSObject, SCStreamOutput, SCStreamDelegate, @unchecked Sendable {
  private let queue = DispatchQueue(label: "asis.sysaudio.samples")
  private var stream: SCStream?
  private var writer: AVAssetWriter?
  private var input: AVAssetWriterInput?
  private var finishing = false

  func start() async {
    do {
      let content = try await SCShareableContent.excludingDesktopWindows(
        false, onScreenWindowsOnly: true)
      guard let display = content.displays.first else {
        fail("no display", code: 2)
      }
      // 부모(ASIS) 앱이 내는 소리(캡처 효과음 등)는 녹화에 넣지 않는다.
      let parentPid = getppid()
      let excluded = content.applications.filter { $0.processID == parentPid }
      let filter = SCContentFilter(
        display: display, excludingApplications: excluded, exceptingWindows: [])
      let config = SCStreamConfiguration()
      config.capturesAudio = true
      config.excludesCurrentProcessAudio = true
      config.sampleRate = 48000
      config.channelCount = 2
      // 영상은 쓰지 않는다 — 최소 크기·최저 빈도로 부담만 줄인다.
      config.width = 2
      config.height = 2
      config.minimumFrameInterval = CMTime(value: 1, timescale: 1)
      let stream = SCStream(filter: filter, configuration: config, delegate: self)
      // .screen 출력이 없으면 SCK 가 프레임마다 "output not found" 로그를 남긴다 — 받아서 버린다.
      try stream.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
      try stream.addStreamOutput(self, type: .audio, sampleHandlerQueue: queue)
      try await stream.startCapture()
      self.stream = stream
      emit("READY")
    } catch {
      fail("start failed: \(error.localizedDescription)", code: 2)
    }
  }

  func stream(_ stream: SCStream, didOutputSampleBuffer sample: CMSampleBuffer,
              of type: SCStreamOutputType) {
    guard type == .audio, !finishing, sample.isValid else { return }
    if writer == nil { beginWriting(at: sample) }
    guard let input = input, input.isReadyForMoreMediaData else { return }
    input.append(sample)
  }

  func stream(_ stream: SCStream, didStopWithError error: Error) {
    FileHandle.standardError.write(Data("error stream stopped: \(error.localizedDescription)\n".utf8))
    finish()
  }

  private func beginWriting(at sample: CMSampleBuffer) {
    do {
      try? FileManager.default.removeItem(at: outputURL)
      let writer = try AVAssetWriter(outputURL: outputURL, fileType: .m4a)
      let settings: [String: Any] = [
        AVFormatIDKey: kAudioFormatMPEG4AAC,
        AVSampleRateKey: 48000,
        AVNumberOfChannelsKey: 2,
        AVEncoderBitRateKey: 192_000,
      ]
      let input = AVAssetWriterInput(mediaType: .audio, outputSettings: settings)
      input.expectsMediaDataInRealTime = true
      writer.add(input)
      guard writer.startWriting() else {
        fail("writer start: \(String(describing: writer.error))", code: 2)
      }
      let pts = sample.presentationTimeStamp
      writer.startSession(atSourceTime: pts)
      self.writer = writer
      self.input = input
      // PTS 는 호스트 클럭 기준 — 지금 호스트 시각과의 차이만큼 벽시계를 되돌려 대응시킨다.
      let hostNow = CMClockGetTime(CMClockGetHostTimeClock()).seconds
      let wallMs = Date().timeIntervalSince1970 * 1000 - (hostNow - pts.seconds) * 1000
      emit(String(format: "FIRST %.6f %.0f", pts.seconds, wallMs))
    } catch {
      fail("writer init: \(error.localizedDescription)", code: 2)
    }
  }

  /** 정상 마무리 — 여러 경로(stdin·시그널·스트림 오류)에서 불려도 한 번만 실행된다. */
  func finish() {
    queue.async {
      if self.finishing { return }
      self.finishing = true
      Task {
        // 이미 멈춘 스트림이면 throw — 마무리는 계속한다.
        try? await self.stream?.stopCapture()
        self.queue.async { self.closeFile() }
      }
    }
  }

  private func closeFile() {
    guard let writer = writer, let input = input else {
      fail("no audio samples received", code: 3)
    }
    input.markAsFinished()
    writer.finishWriting {
      if writer.status == .completed {
        emit("DONE")
        exit(0)
      }
      fail("finish failed: \(String(describing: writer.error))", code: 4)
    }
  }
}

let recorder = AudioRecorder()

// 시그널은 기본 동작(즉시 종료)을 끄고 정상 마무리로 돌린다.
signal(SIGINT, SIG_IGN)
signal(SIGTERM, SIG_IGN)
let sigint = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)
sigint.setEventHandler { recorder.finish() }
sigint.resume()
let sigterm = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
sigterm.setEventHandler { recorder.finish() }
sigterm.resume()

// stdin 감시 — 'q' 또는 EOF(부모 사망)면 마무리. 부모가 죽어도 헬퍼가 고아로 남지 않는다.
Thread.detachNewThread {
  while true {
    let data = FileHandle.standardInput.availableData
    if data.isEmpty || data.contains(UInt8(ascii: "q")) {
      recorder.finish()
      return
    }
  }
}

Task { await recorder.start() }
dispatchMain()
