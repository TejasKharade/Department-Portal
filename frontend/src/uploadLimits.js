const MB = 1024 * 1024;
const policies = {
  lab: { size: 5 * MB, count: 10, limit: "at most 5 MB" },
  leave: { size: 3 * MB, count: 5, limit: "at most 3 MB" },
  material: { size: 50 * MB, limit: "smaller than 50 MB" },
};

export function uploadLimitMessage(files, kind, existingCount = 0) {
  const policy = policies[kind];
  if (policy.count && existingCount + files.length > policy.count) {
    return kind === "leave" ? "A leave request can contain up to 5 proof files." :
      "A submission can contain up to 10 files.";
  }
  const oversized = files.find((file) => kind === "material" ? file.size >= policy.size : file.size > policy.size);
  return oversized ? `“${oversized.name}” must be ${policy.limit}.` : "";
}
