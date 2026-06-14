/**
 * core/static/admin/js/tool_import_inject.js
 *
 * Injects the AI Tool Importer form (passed via extra_context["import_form_html"])
 * above the tool changelist results table in the Django admin.
 */
(function () {
  "use strict";

  function injectImportForm() {
    // The form HTML is stored in a hidden element by the changelist template override.
    // We use a Django admin block extension trick: look for a data attribute on the body.
    // Alternatively, find the content block and prepend our form.

    // Find the changelist form (the main tool table wrapper)
    var contentMain = document.getElementById("content-main");
    if (!contentMain) return;

    // Find the import_form_html injected as a script tag by the Django template
    var scriptTag = document.getElementById("import-form-data");
    if (!scriptTag) return;

    var formHtml = scriptTag.textContent || scriptTag.innerHTML;
    if (!formHtml) return;

    // Create a wrapper and insert before the first child of content-main
    var wrapper = document.createElement("div");
    wrapper.innerHTML = formHtml;
    contentMain.insertBefore(wrapper, contentMain.firstChild);
  }

  document.addEventListener("DOMContentLoaded", injectImportForm);
})();
