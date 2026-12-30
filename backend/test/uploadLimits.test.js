const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const multer = require("multer");
const { uploadOptions, handleUploadLimits } = require("../src/middleware/uploadLimits");

test("upload size and count limits", async () => {
  const app = express();
  for (const kind of ["lab", "leave", "material"]) {
    const upload = multer({ storage: multer.memoryStorage(), ...uploadOptions(kind) });
    app.post(`/${kind}`, handleUploadLimits(upload.array("files"), kind), (req, res) => res.json({ count: req.files.length }));
  }
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const MB = 1024 * 1024;
  async function upload(kind, sizes) {
    const body = new FormData();
    for (const size of sizes) body.append("files", new Blob([new Uint8Array(size)]), "test.bin");
    return fetch(`${base}/${kind}`, { method: "POST", body });
  }
  try {
    assert.equal((await upload("lab", [5 * MB])).status, 200);
    assert.equal((await upload("lab", [5 * MB + 1])).status, 413);
    assert.equal((await upload("lab", Array(11).fill(1))).status, 413);
    assert.equal((await upload("leave", Array(5).fill(3 * MB))).status, 200);
    assert.equal((await upload("leave", [3 * MB + 1])).status, 413);
    assert.equal((await upload("leave", Array(6).fill(1))).status, 413);
    assert.equal((await upload("material", Array(12).fill(1))).status, 200);
    const oversized = await upload("material", [50 * MB]);
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).code, "UPLOAD_LIMIT_EXCEEDED");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
