function parseIsoDate(value, fieldName) {
  if (!value) {
    return { error: `Missing query parameter: ${fieldName}` };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { error: `Invalid ISO date for parameter: ${fieldName}` };
  }

  return { date };
}

function validateRangeQuery(from, to) {
  const fromResult = parseIsoDate(from, "from");
  if (fromResult.error) {
    return { error: fromResult.error };
  }

  const toResult = parseIsoDate(to, "to");
  if (toResult.error) {
    return { error: toResult.error };
  }

  if (fromResult.date > toResult.date) {
    return { error: "Query parameter 'from' must be earlier than or equal to 'to'" };
  }

  return { from: fromResult.date, to: toResult.date };
}

module.exports = { validateRangeQuery };
