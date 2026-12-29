// MDM subjects and their tutorials require a matching student enrollment.
function studentCourseFilter(student) {
  const mdmCode = student.assignedMdmCourseCode;
  const branches = [{ category: { $ne: "MDM" }, mdmSubjectCode: null }];
  if (mdmCode) {
    branches.push(
      { category: "MDM", code: mdmCode },
      { mdmSubjectCode: mdmCode }
    );
  }
  return {
    isActive: true,
    track: { $in: ["ALL", student.assignedTrack] },
    $or: branches
  };
}

module.exports = { studentCourseFilter };
