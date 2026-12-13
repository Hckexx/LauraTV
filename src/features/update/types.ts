export type AppRelease = {
  id: string;
  platform: 'android';
  versionName: string;
  versionCode: number;
  releaseNotes: string | null;
  apkPath: string | null;
  publishedAt: string;
  /** true = older versions are blocked; false = a dismissible "update available" prompt. */
  isMandatory: boolean;
};

export type CachedReleasePolicy = {
  latestVersionCode: number;
  latestVersionName: string;
  releaseNotes: string | null;
  apkPath: string | null;
  isMandatory: boolean;
  checkedAt: number;
};

export type UpdateGateState =
  | {
      status: 'checking';
    }
  | {
      status: 'allowed';
    }
  | {
      status: 'required';
      release: AppRelease;
    }
  | {
      status: 'optional';
      release: AppRelease;
    }
  | {
      status: 'failed-but-allowed';
    };