/**
 * Transparent skill-matching utility.
 * Compares candidate skills against job requiredSkills (case-insensitive).
 * Note: This is an informational guide only and not an objective hiring decision.
 */
const computeSkillMatch = (candidateSkills = [], requiredSkills = []) => {
  const normalizedCandidate = new Set(
    (candidateSkills || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean)
  );
  const cleanRequired = (requiredSkills || []).map((s) => String(s).trim()).filter(Boolean);

  if (cleanRequired.length === 0) {
    return {
      matchPercentage: 0,
      matchedSkills: [],
      missingSkills: [],
      disclaimer: 'Informational skill overlap only; does not represent a hiring decision.',
    };
  }

  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of cleanRequired) {
    if (normalizedCandidate.has(skill.toLowerCase())) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  const matchPercentage = Math.round((matchedSkills.length / cleanRequired.length) * 100);

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    disclaimer: 'Informational skill overlap only; does not represent a hiring decision.',
  };
};

module.exports = { computeSkillMatch };
