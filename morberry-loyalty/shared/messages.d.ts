export declare const bowls: (n: number) => string;
export declare function progress(
  stamps: number,
  target: number,
): { stamps: number; target: number; remaining: number; percent: number; complete: boolean };
export declare function remainingHeadline(stamps: number, target: number): string;
export declare function stampToast(stamps: number, target: number, added?: number): { title: string; body: string };
export declare const REDEEMED_TOAST: { title: string; body: string };
export declare function walletStatus(s: { stamps: number; target: number; round: number; lastEvent?: string }): string;
