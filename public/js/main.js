// Small client-side helpers written with plain JavaScript and the DOM API.
document.addEventListener('DOMContentLoaded', () => {
  // 1. Show flash messages as toasts
  document.querySelectorAll('.toast').forEach(el => new bootstrap.Toast(el).show());

  // 2. Client-side form validation (the server validates again)
  document.querySelectorAll('form.needs-validation').forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      }
      form.classList.add('was-validated');
    });
  });

  // 3. Ask for confirmation before destructive actions
  document.querySelectorAll('form[data-confirm]').forEach(form => {
    form.addEventListener('submit', event => {
      if (!confirm(form.dataset.confirm)) event.preventDefault();
    });
  });

  // 4. Limit how many checkboxes can be ticked (e.g. at most five preferred sectors)
  document.querySelectorAll('[data-max-checked]').forEach(group => {
    const max = Number(group.dataset.maxChecked);
    const boxes = group.querySelectorAll('input[type="checkbox"]');
    const update = () => {
      const count = [...boxes].filter(b => b.checked).length;
      boxes.forEach(b => { b.disabled = !b.checked && count >= max; });
    };
    boxes.forEach(b => b.addEventListener('change', update));
    update();
  });

  // 5. Simple table search: hides rows that do not contain the typed text
  document.querySelectorAll('.table-search').forEach(input => {
    const table = document.getElementById(input.dataset.table);
    input.addEventListener('input', () => {
      const text = input.value.toLowerCase();
      table.querySelectorAll('tbody tr').forEach(row => {
        row.style.display = row.textContent.toLowerCase().includes(text) ? '' : 'none';
      });
    });
  });
});
