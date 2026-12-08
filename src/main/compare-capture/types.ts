export type CompareReviewBox = { x: number; y: number; w: number; h: number };

export type CompareReviewData = {
  before: Uint8Array<ArrayBuffer>;
  after: Uint8Array<ArrayBuffer>;
  mask: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
  unit: number;
  boxes: CompareReviewBox[];
};

export type CompareReviewAPI = {
  get: () => Promise<CompareReviewData>;
  openInEditor: (highlight: boolean) => Promise<void>;
  copy: (highlight: boolean) => Promise<void>;
  close: () => void;
};
