import { describe, it, expect } from "vitest";
import { moveActorInDsl, resizeActorInDsl, extractNodeKey, type ActorSnapshot } from "./cdl-actor-move";

const snapshot: ActorSnapshot = {
  name: "Client",
  laneX: 100,
  laneY: 50,
  laneW: 120,
  laneH: 400,
  nodes: [
    { key: "header", cx: 160, cy: 80, w: 100, h: 40 },
    { key: "footer", cx: 160, cy: 420, w: 100, h: 40 },
  ],
};

const baseSrc = `title: "T"
type: sequence

actors:
  - Client
  - API

flow:
  - Client -> API: "req"
`;

describe("moveActorInDsl", () => {
  it("lane と全 node に同じ delta が適用される", () => {
    const out = moveActorInDsl(baseSrc, snapshot, 50, 30);
    // lane 側
    expect(out).toContain("posX: 150");
    expect(out).toContain("posY: 80");
    // node 側 (header cx 160+50=210 / cy 80+30=110、 footer cx 210 / cy 450)
    expect(out).toContain("210");
    expect(out).toContain("110");
    expect(out).toContain("450");
  });

  it("node の相対配置が保たれる (header と footer の間隔が不変)", () => {
    const out = moveActorInDsl(baseSrc, snapshot, 50, 30);
    const headerY = Number(out.match(/header:\s*\{[^}]*posY:\s*(-?\d+)/)?.[1] ?? NaN);
    const footerY = Number(out.match(/footer:\s*\{[^}]*posY:\s*(-?\d+)/)?.[1] ?? NaN);
    expect(Number.isNaN(headerY)).toBe(false);
    expect(Number.isNaN(footerY)).toBe(false);
    // 移動前の間隔 (420 - 80 = 340) が保たれる
    expect(footerY - headerY).toBe(340);
  });

  it("lane には posW / posH を書かない (lifeline 高さの自動計算を止めないため)", () => {
    const out = moveActorInDsl(baseSrc, snapshot, 50, 30);
    // lane 行 (Client の直下、 nodes より前) に posW / posH が現れない
    const laneLine = out.split("\n").find((l) => /^\s*-\s*Client:/.test(l)) ?? "";
    const laneTopLevel = laneLine.slice(0, laneLine.indexOf("nodes:") >= 0 ? laneLine.indexOf("nodes:") : undefined);
    expect(laneTopLevel).not.toContain("posW");
    expect(laneTopLevel).not.toContain("posH");
  });

  it("delta 0 でも lane / node に座標が書き出される (固定化)", () => {
    const out = moveActorInDsl(baseSrc, snapshot, 0, 0);
    expect(out).toContain("posX: 100");
    expect(out).toContain("posY: 50");
    expect(out).toContain("header:");
    expect(out).toContain("footer:");
  });

  it("対象外 actor (API) は書き換わらない", () => {
    const out = moveActorInDsl(baseSrc, snapshot, 50, 30);
    // API 行は元のまま (inline map 化されない)
    expect(out).toMatch(/^\s*- API\s*$/m);
  });
});

describe("resizeActorInDsl", () => {
  it("anchor 固定で lane と node が比例拡大する", () => {
    // anchor = lane 左上 (100, 50)、 2 倍に拡大
    const out = resizeActorInDsl(baseSrc, snapshot, 2, 2, 100, 50);
    // lane = anchor 位置は不変、 サイズ 2 倍
    expect(out).toContain("posX: 100");
    expect(out).toContain("posY: 50");
    expect(out).toContain("posW: 240");
    expect(out).toContain("posH: 800");
  });

  it("node が anchor からの相対距離に比例して動く", () => {
    const out = resizeActorInDsl(baseSrc, snapshot, 2, 2, 100, 50);
    // header cx = 100 + (160-100)*2 = 220、 cy = 50 + (80-50)*2 = 110
    const headerX = Number(out.match(/header:\s*\{[^}]*posX:\s*(-?\d+)/)?.[1] ?? NaN);
    const headerY = Number(out.match(/header:\s*\{[^}]*posY:\s*(-?\d+)/)?.[1] ?? NaN);
    expect(headerX).toBe(220);
    expect(headerY).toBe(110);
  });

  it("node のサイズも比例する", () => {
    const out = resizeActorInDsl(baseSrc, snapshot, 2, 3, 100, 50);
    const headerW = Number(out.match(/header:\s*\{[^}]*posW:\s*(-?\d+)/)?.[1] ?? NaN);
    const headerH = Number(out.match(/header:\s*\{[^}]*posH:\s*(-?\d+)/)?.[1] ?? NaN);
    expect(headerW).toBe(200); // 100 * 2
    expect(headerH).toBe(120); // 40 * 3
  });

  it("縮小 (scale < 1) も同じ式で動く", () => {
    const out = resizeActorInDsl(baseSrc, snapshot, 0.5, 0.5, 100, 50);
    expect(out).toContain("posW: 60"); // 120 * 0.5
    expect(out).toContain("posH: 200"); // 400 * 0.5
  });
});

describe("extractNodeKey", () => {
  it("hyphen 形式 = client-header → header", () => {
    expect(extractNodeKey("client-header", "Client", "client")).toBe("header");
  });

  it("double underscore 形式 (parts merge) = achievement1__ring → ring", () => {
    expect(extractNodeKey("achievement1__ring", "achievement1", "achievement1")).toBe("ring");
  });

  it("sequence step 形式 = s1-client → s1", () => {
    expect(extractNodeKey("s1-client", "Client", "client")).toBe("s1");
  });

  it("別 actor の node は null", () => {
    expect(extractNodeKey("api-header", "Client", "client")).toBeNull();
  });

  it("actor 名と無関係な id は null", () => {
    expect(extractNodeKey("unrelated-node", "Client", "client")).toBeNull();
  });

  it("slug と name が異なる場合、 両方で照合する", () => {
    // 表示名 "My Client" / slug "my-client" のどちらの id でも解決できる
    expect(extractNodeKey("my-client-header", "My Client", "my-client")).toBe("header");
    expect(extractNodeKey("My Client-header", "My Client", "my-client")).toBe("header");
  });
});
