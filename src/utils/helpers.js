// Small helpers shared by controllers.

function setFlash(req, type, message) {
  req.session.flash = { type, message };
}

// Form fields with several values (checkboxes / multi-selects) arrive as a string or an array.
function toIdArray(value) {
  if (value === undefined || value === null || value === '') return [];
  const list = Array.isArray(value) ? value : [value];
  return [...new Set(list.map(Number).filter(n => Number.isInteger(n) && n > 0))];
}

module.exports = { setFlash, toIdArray };
