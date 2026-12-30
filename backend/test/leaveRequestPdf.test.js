import test from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import fs from "node:fs/promises";
import mongoose from "mongoose";
import Student from "../src/models/student.js";
import Faculty from "../src/models/Faculty.js";
import LeaveRequest from "../src/models/LeaveRequest.js";
import { buildLeaveRequestPdf } from "../src/services/leaveRequestPdf.js";
import {
  updateLeaveRequest,
  addLeaveProofFiles,
  removeLeaveProofFile
} from "../src/controllers/leaveRequestController.js";

function pdfText(buffer) {
  const raw = buffer.toString("latin1");
  const streams = [...raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)];
  return streams.flatMap((match) => {
    try {
      const content = inflateSync(Buffer.from(match[1], "latin1")).toString("latin1");
      return [...content.matchAll(/<([0-9a-f]+)>/gi)]
        .map((hex) => Buffer.from(hex[1], "hex").toString("latin1"));
    } catch {
      return [];
    }
  }).join("");
}

const student = { _id: new mongoose.Types.ObjectId(), name: "Test Student", rollNo: "34135" };
const faculty = { _id: new mongoose.Types.ObjectId(), name: "Test Faculty" };

function makeRequest() {
  return new LeaveRequest({
    student: student._id,
    assignedFaculty: faculty._id,
    startDate: "2026-12-01",
    endDate: "2026-12-02",
    reason: "Original reason",
    proofFiles: [{ fileName: "proof.png", filePath: "test/proof.png", fileSize: 10 }],
    status: "PENDING",
    __v: 3
  });
}

test("PDF includes the student's roll number and current request details", async () => {
  const request = makeRequest();
  const pdf = await buildLeaveRequestPdf({ request, student, faculty, proofFiles: request.proofFiles });
  assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
  const text = pdfText(pdf);
  assert.match(text, /Roll No: 34135/);
  assert.match(text, /Original reason/);
  assert.match(text, /proof.png/);
});

test("pending edits and proof changes save a matching PDF with a version guard", async (t) => {
  t.mock.method(Student, "findOne", async () => student);
  t.mock.method(Faculty, "findById", async () => faculty);
  t.mock.method(fs, "unlink", async () => {});
  let request;
  let saved;
  t.mock.method(LeaveRequest, "findOne", async () => request);
  t.mock.method(LeaveRequest, "findOneAndUpdate", async (filter, update) => {
    saved = { filter, update };
    return { _id: request._id };
  });

  async function invoke(handler, body = {}, files = [], fileId) {
    request = makeRequest();
    const req = {
      params: { prn: "F24AD035", requestId: String(request._id), fileId: fileId || String(request.proofFiles[0]._id) },
      user: { id: String(student._id), role: "student" },
      body,
      files
    };
    const res = { status() { return this; }, json(value) { return value; } };
    let error;
    await handler(req, res, (err) => { error = err; });
    if (error) throw error;
    assert.equal(saved.filter.__v, 3);
    assert.equal(saved.filter.status, "PENDING");
    assert.equal(saved.update.$inc.__v, 1);
    assert.equal(saved.update.$set.requestPdf.contentType, "application/pdf");
    return pdfText(saved.update.$set.requestPdf.data);
  }

  assert.match(await invoke(updateLeaveRequest, { reason: "Updated reason" }), /Updated reason/);
  const added = await invoke(addLeaveProofFiles, {}, [
    { originalname: "new.pdf", path: "test/new.pdf", mimetype: "application/pdf", size: 12 }
  ]);
  assert.match(added, /new.pdf/);
  assert.doesNotMatch(await invoke(removeLeaveProofFile), /proof.png/);
});
