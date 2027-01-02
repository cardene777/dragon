type Artwork = typeof import("./figure-extras");
let artwork: Artwork | undefined;
let loading: Promise<void> | undefined;

export async function loadFigureExtras(): Promise<void> {
  loading ??= import("./figure-extras").then((parts) => {
    artwork = parts;
  });
  try {
    await loading;
  } catch (error) {
    loading = undefined;
    throw error;
  }
}

function ready(): Artwork {
  if (!artwork) throw new Error("Number and receipt artwork must be loaded before drawing");
  return artwork;
}

export const imageNumbers: Artwork["imageNumbers"] = (...args) => ready().imageNumbers(...args);
export const unnumberedCaptions: Artwork["unnumberedCaptions"] = (...args) =>
  ready().unnumberedCaptions(...args);
export const placeEdgeNumbers: Artwork["placeEdgeNumbers"] = (...args) =>
  ready().placeEdgeNumbers(...args);
export const drawReceipt: Artwork["drawReceipt"] = (...args) => ready().drawReceipt(...args);
export const fitExportReceipts: Artwork["fitExportReceipts"] = (...args) =>
  ready().fitExportReceipts(...args);
export const playbackReceipts: Artwork["playbackReceipts"] = (...args) =>
  ready().playbackReceipts(...args);
export const receiptLook: Artwork["receiptLook"] = (...args) => ready().receiptLook(...args);
export const withImageReceipts: Artwork["withImageReceipts"] = (...args) =>
  ready().withImageReceipts(...args);
