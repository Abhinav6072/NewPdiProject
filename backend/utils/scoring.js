/**
 * Compute completion progress, category-wise scores, and overall condition
 * purely from actual inspector checkpoint observations (never fabricates data).
 */
function computeInspectionMetrics(results = []) {
  if (!Array.isArray(results) || results.length === 0) {
    return {
      progressPercent: 0,
      overallScore: 0,
      overallCondition: 'Pending',
      categoryScores: [],
    };
  }

  let completed = 0;
  let totalWeightPoints = 0;
  let earnedWeightPoints = 0;
  const byCategory = new Map();

  for (const item of results) {
    const cat = item.categoryName || 'General';
    if (!byCategory.has(cat)) {
      byCategory.set(cat, {
        categoryName: cat,
        passCount: 0,
        minorCount: 0,
        majorCount: 0,
        naCount: 0,
        earned: 0,
        possible: 0,
      });
    }
    const bucket = byCategory.get(cat);

    if (item.status && item.status !== 'Pending') {
      completed += 1;
    }

    if (item.status === 'Pass') {
      bucket.passCount += 1;
      bucket.earned += 100;
      bucket.possible += 100;
      earnedWeightPoints += 100;
      totalWeightPoints += 100;
    } else if (item.status === 'Minor Issue') {
      bucket.minorCount += 1;
      bucket.earned += 60;
      bucket.possible += 100;
      earnedWeightPoints += 60;
      totalWeightPoints += 100;
    } else if (item.status === 'Major Issue') {
      bucket.majorCount += 1;
      bucket.earned += 15;
      bucket.possible += 100;
      earnedWeightPoints += 15;
      totalWeightPoints += 100;
    } else if (item.status === 'Not Applicable') {
      bucket.naCount += 1;
    }
  }

  const progressPercent = Math.round((completed / results.length) * 100);
  const overallScore = totalWeightPoints > 0
    ? Math.round((earnedWeightPoints / totalWeightPoints) * 100)
    : 0;

  let overallCondition = 'Pending';
  if (totalWeightPoints > 0) {
    if (overallScore >= 90) overallCondition = 'Excellent';
    else if (overallScore >= 75) overallCondition = 'Good';
    else if (overallScore >= 55) overallCondition = 'Fair';
    else if (overallScore >= 35) overallCondition = 'Needs Attention';
    else overallCondition = 'Critical';
  }

  const categoryScores = Array.from(byCategory.values()).map((b) => ({
    categoryName: b.categoryName,
    score: b.possible > 0 ? Math.round((b.earned / b.possible) * 100) : 100,
    passCount: b.passCount,
    minorCount: b.minorCount,
    majorCount: b.majorCount,
    naCount: b.naCount,
  }));

  return { progressPercent, overallScore, overallCondition, categoryScores };
}

module.exports = { computeInspectionMetrics };
