// Departments and sectors are both simple "name only" lists with the same
// add / edit / update / delete / list screens, so one small factory builds both controllers.
const v = require('../utils/validation');
const { setFlash } = require('../utils/helpers');

const FK_IN_USE = 1451; // MySQL error number: row is referenced by a foreign key

function makeLookupController({ model, label, plural, basePath }) {
  async function renderList(res, extra = {}, status = 200) {
    res.status(status).render('admin/lookup-list', {
      title: plural, label, plural, basePath, items: await model.findAll(), ...extra
    });
  }

  return {
    list: (req, res) => renderList(res),

    async create(req, res) {
      const name = v.trim(req.body.name);
      const errors = v.validateName(req.body, `${label} name`);
      if (!errors.name && await model.findByName(name)) errors.name = `This ${label.toLowerCase()} already exists.`;
      if (Object.keys(errors).length) return renderList(res, { values: { name }, errors }, 400);
      await model.create(name);
      setFlash(req, 'success', `${label} "${name}" added.`);
      res.redirect(basePath);
    },

    async editForm(req, res) {
      const item = await model.findById(req.params.id);
      if (!item) return res.status(404).render('error', { title: 'Not found', message: `${label} not found.` });
      res.render('admin/lookup-edit', { title: `Edit ${label}`, label, basePath, item, values: { name: item.name } });
    },

    async update(req, res) {
      const item = await model.findById(req.params.id);
      if (!item) return res.status(404).render('error', { title: 'Not found', message: `${label} not found.` });
      const name = v.trim(req.body.name);
      const errors = v.validateName(req.body, `${label} name`);
      const existing = !errors.name && await model.findByName(name);
      if (existing && existing.id !== item.id) errors.name = `This ${label.toLowerCase()} already exists.`;
      if (Object.keys(errors).length) {
        return res.status(400).render('admin/lookup-edit', { title: `Edit ${label}`, label, basePath, item, values: { name }, errors });
      }
      await model.update(item.id, name);
      setFlash(req, 'success', `${label} updated.`);
      res.redirect(basePath);
    },

    async remove(req, res) {
      try {
        await model.remove(req.params.id);
        setFlash(req, 'success', `${label} deleted.`);
      } catch (err) {
        if (err.errno !== FK_IN_USE) throw err;
        setFlash(req, 'danger', `This ${label.toLowerCase()} is in use by students or companies and cannot be deleted.`);
      }
      res.redirect(basePath);
    }
  };
}

module.exports = makeLookupController;
