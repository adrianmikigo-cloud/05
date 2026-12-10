/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — configuration controls
 * Renders the collapsible configuration sections into the center panel
 * and binds every input back into UWM.config. A single delegated
 * listener updates the config and calls UWM.refresh() (preview + prompt).
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---- small builders --------------------------------------------------- */
  function range(label, path, value, min, max, step, unit) {
    return `<div class="field">
      <label class="field-label" for="b_${path}">${esc(label)}</label>
      <div class="range-row">
        <input id="b_${path}" class="ctrl-range" type="range" min="${min}" max="${max}" step="${step || 1}" value="${value}" data-bind="${path}" />
        <span class="range-val" data-rangefor="${path}">${value}${unit ? ' ' + unit : ''}</span>
      </div>
    </div>`;
  }
  function number(label, path, value, min, max, step, unit) {
    const attrs = (min != null ? `min="${min}"` : '') + (max != null ? ` max="${max}"` : '') + (step ? ` step="${step}"` : '');
    return `<div class="field">
      <label class="field-label" for="b_${path}">${esc(label)}</label>
      <div class="num-row">
        <input id="b_${path}" class="ctrl-number" type="number" ${attrs} value="${value}" data-bind="${path}" />
        ${unit ? `<span class="num-unit">${esc(unit)}</span>` : ''}
      </div>
    </div>`;
  }
  function text(label, path, value, placeholder) {
    return `<div class="field">
      <label class="field-label" for="b_${path}">${esc(label)}</label>
      <input id="b_${path}" class="ctrl-text" type="text" value="${esc(value)}" placeholder="${esc(placeholder || '')}" data-bind="${path}" />
    </div>`;
  }
  function select(label, path, value, options) {
    const opts = options.map(o => {
      let v, l;
      if (typeof o === 'string') { v = o; l = o; }
      else if (typeof o === 'number') { v = o; l = String(o); }
      else { v = o.value; l = o.label; }
      return `<option value="${esc(v)}"${v == value ? ' selected' : ''}>${esc(l)}</option>`;
    }).join('');
    return `<div class="field">
      <label class="field-label" for="b_${path}">${esc(label)}</label>
      <select id="b_${path}" class="ctrl-select" data-bind="${path}">${opts}</select>
    </div>`;
  }
  function checkbox(label, path, value, hint) {
    return `<label class="check-row">
      <input type="checkbox" class="ctrl-check" data-bind="${path}" ${value ? 'checked' : ''} />
      <span>${esc(label)}</span>
      ${hint ? `<small class="check-hint">${esc(hint)}</small>` : ''}
    </label>`;
  }
  function color(label, bgKey, prop, value) {
    // value is a hex string used for both picker + hex input
    return `<div class="field field-color">
      <label class="field-label">${esc(label)}</label>
      <div class="color-row">
        <input type="color" class="ctrl-color" value="${esc(value)}" data-bg="${bgKey}" data-bgprop="${prop}" />
        <input type="text" class="ctrl-hex" value="${esc(value)}" data-bg="${bgKey}" data-bgprop="${prop}" maxlength="9" />
      </div>
    </div>`;
  }

  function section(id, title, desc, body, open) {
    return `<details class="cfg-section" id="cfg-${id}"${open ? ' open' : ''}>
      <summary class="cfg-summary">
        <span class="cfg-title">${esc(title)}</span>
        <span class="cfg-chev" aria-hidden="true">▾</span>
      </summary>
      ${desc ? `<p class="cfg-desc">${esc(desc)}</p>` : ''}
      <div class="cfg-body">${body}</div>
    </details>`;
  }

  /* ---- background editor ------------------------------------------------ */
  function backgroundEditor(label, key, bg) {
    const stops = bg.gradientStops || ['#1f2430', '#0f1115'];
    return `<div class="bg-editor" data-bgeditor="${key}">
      <div class="bg-head"><strong>${esc(label)}</strong></div>
      <div class="bg-grid">
        ${color('Color', key, 'color', bg.color)}
        <div class="field">
          <label class="field-label">Preset</label>
          <select class="ctrl-select" data-bg="${key}" data-bgprop="preset">
            <option value="custom"${bg.preset === 'custom' ? ' selected' : ''}>Custom</option>
            <option value="light"${bg.preset === 'light' ? ' selected' : ''}>Light</option>
            <option value="dark"${bg.preset === 'dark' ? ' selected' : ''}>Dark</option>
          </select>
        </div>
      </div>
      <div class="bg-toggles">
        ${checkbox('Transparent', key + '.transparent', bg.transparent)}
        ${checkbox('Gradient', key + '.gradient', bg.gradient)}
      </div>
      <div class="bg-grad"${bg.gradient ? '' : ' hidden'}>
        <div class="field">
          <label class="field-label">Gradient type</label>
          <select class="ctrl-select" data-bg="${key}" data-bgprop="gradientType">
            <option value="linear"${bg.gradientType === 'linear' ? ' selected' : ''}>Linear</option>
            <option value="radial"${bg.gradientType === 'radial' ? ' selected' : ''}>Radial</option>
          </select>
        </div>
        <div class="field">
          <label class="field-label">Stop 1</label>
          <div class="color-row">
            <input type="color" class="ctrl-color" value="${esc(stops[0])}" data-bg="${key}" data-bgprop="gradientStops" data-index="0" />
            <input type="text" class="ctrl-hex" value="${esc(stops[0])}" data-bg="${key}" data-bgprop="gradientStops" data-index="0" maxlength="9" />
          </div>
        </div>
        <div class="field">
          <label class="field-label">Stop 2</label>
          <div class="color-row">
            <input type="color" class="ctrl-color" value="${esc(stops[1])}" data-bg="${key}" data-bgprop="gradientStops" data-index="1" />
            <input type="text" class="ctrl-hex" value="${esc(stops[1])}" data-bg="${key}" data-bgprop="gradientStops" data-index="1" maxlength="9" />
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---- menu editor ----------------------------------------------------- */
  function menuEditor(label, key, m) {
    return `<div class="menu-editor" data-menueditor="${key}">
      <div class="bg-head"><strong>${esc(label)}</strong>
        <label class="check-row inline">
          <input type="checkbox" class="ctrl-check" data-menu="${key}" data-mprop="enabled" ${m.enabled ? 'checked' : ''} />
          <span>Enabled</span>
        </label>
      </div>
      <div class="bg-grid">
        ${select('Position', key + '.position', m.position, ['top','left','right','bottom','secondary','mobile'])}
        ${select('Positioning', key + '.positioning', m.positioning, ['static','sticky','fixed'])}
        ${number('Items', key + '.items', m.items, 0, 50)}
        ${select('Width', key + '.width', m.width, ['auto','100%','240','280','320'])}
        ${number('Height', key + '.height', m.height, 0, 400, 1, 'px')}
        ${number('Font size', key + '.fontSize', m.fontSize, 8, 40, 1, 'px')}
        ${number('Radius', key + '.radius', m.radius, 0, 40, 1, 'px')}
      </div>
      <div class="bg-grid">
        ${color('Background', key, 'bgColor', m.bgColor)}
        ${color('Text', key, 'textColor', m.textColor)}
        ${color('Active item', key, 'activeColor', m.activeColor)}
      </div>
      <div class="sub-head">Menu behavior</div>
      ${select('Display mode', key + '.display', m.display, UWM.DISPLAY_MODES)}
      <div class="bg-toggles">
        ${checkbox('Collapsible (fold/unfold)', key + '.collapsible', m.collapsible)}
        ${checkbox('Auto-hide', key + '.autoHide', m.autoHide)}
        ${checkbox('Slide-out on click', key + '.slideOut', m.slideOut)}
      </div>
      <div class="bg-toggles">
        ${checkbox('Hover effects', key + '.hover', m.hover)}
        ${checkbox('Borders', key + '.borders', m.borders)}
      </div>
    </div>`;
  }

  /* ---- main render ----------------------------------------------------- */
  function render(container) {
    const c = UWM.config;
    let html = '';

    /* ---- 0. Project (read-only info) ---- */
    const proj = c.project;
    const projInfo = proj.projectDirectory
      ? `<div class="proj-info">
          <div class="kv"><span>Project</span><b>${esc(proj.projectDirectory || '—')}</b></div>
          <div class="kv"><span>Subdirectory</span><b>${esc(proj.subdirectory || '—')}</b></div>
          <div class="kv"><span>Branch</span><b>${esc(proj.branch || proj.defaultBranch || '—')}</b></div>
          <div class="kv"><span>Files discovered</span><b>${proj.fileCount || 0}</b></div>
          <div class="kv"><span>Selected paths</span><b>${(proj.selectedPaths || []).length}</b></div>
          <p class="note">Selecting a project never modifies any file. This tool only reads repository structure to build a prompt.</p>
        </div>`
      : `<p class="note">No project selected yet. Use the browser on the left to pick a repository and a project directory.</p>`;
    html += section('proj', '① Project selection', 'Read-only discovery from GitHub. Choosing a folder never triggers any change.', projInfo, true);

    /* ---- 1. Main layout ---- */
    const ml = c.mainLayout;
    html += section('layout', '② Main layout', 'Multi-column grid and spacing. Column counts are set independently for desktop, tablet and mobile.',
      select('Columns — desktop', 'mainLayout.columns', ml.columns, UWM.COLUMN_OPTIONS) +
      select('Columns — tablet', 'mainLayout.columnsTablet', ml.columnsTablet, UWM.COLUMN_OPTIONS) +
      select('Columns — mobile', 'mainLayout.columnsMobile', ml.columnsMobile, UWM.COLUMN_OPTIONS) +
      select('Column ratio', 'mainLayout.columnRatio', ml.columnRatio, UWM.COLUMN_RATIOS) +
      number('Column gap', 'mainLayout.columnGap', ml.columnGap, 0, 80, 2, 'px') +
      select('Main content width', 'mainLayout.mainContentWidth', ml.mainContentWidth, ['container','wide','full']) +
      number('Maximum content width', 'mainLayout.maxContentWidth', ml.maxContentWidth, 400, 2400, 10, 'px') +
      select('Sidebar position', 'mainLayout.sidebarPosition', ml.sidebarPosition, ['left','right','both','none']) +
      number('Sidebar width', 'mainLayout.sidebarWidth', ml.sidebarWidth, 120, 600, 10, 'px') +
      select('Main content alignment', 'mainLayout.mainContentAlignment', ml.mainContentAlignment, ['start','center','end','stretch']) +
      select('Grid layout', 'mainLayout.gridLayout', ml.gridLayout, ['flex','grid','block']) +
      checkbox('Responsive layout', 'mainLayout.responsiveLayout', ml.responsiveLayout) +
      number('Container spacing', 'mainLayout.containerSpacing', ml.containerSpacing, 0, 80, 2, 'px') +
      number('Internal spacing', 'mainLayout.internalSpacing', ml.internalSpacing, 0, 80, 2, 'px') +
      number('External spacing', 'mainLayout.externalSpacing', ml.externalSpacing, 0, 120, 2, 'px'), false);

    /* ---- 2. Backgrounds ---- */
    const bgs = c.backgrounds;
    let bgHtml = '';
    [['main','Main page'],['header','Header'],['nav','Navigation'],['content','Main content'],
     ['leftSidebar','Left sidebar'],['rightSidebar','Right sidebar'],['footer','Footer'],
     ['card','Card'],['section','Section']].forEach(([k, l]) => {
      bgHtml += backgroundEditor(l, k, bgs[k]);
    });
    html += section('bg', '③ Backgrounds', 'Color, gradient and transparent options for every surface.', bgHtml, false);

    /* ---- 3. Menus ---- */
    const mns = c.menus;
    let menuHtml = '';
    [['topHorizontal','Top horizontal'],['leftVertical','Left vertical'],['rightVertical','Right vertical'],
     ['bottomFixed','Bottom fixed'],['secondary','Secondary'],['mobile','Mobile']].forEach(([k, l]) => {
      menuHtml += menuEditor(l, k, mns[k]);
    });
    html += section('menus', '④ Menus', 'Independent settings for every menu type.', menuHtml, false);

    /* ---- 4. Sidebars ---- */
    const sb = c.sidebars;
    html += section('sidebars', '⑤ Sidebars', 'Edge-positioned sidebar menus with fold, icon-only, auto-hide and slide-out behaviors.',
      `<div class="bg-editor"><div class="bg-head"><strong>Left sidebar</strong>
        <label class="check-row inline"><input type="checkbox" class="ctrl-check" data-sidebar="left" data-spprop="enabled" ${sb.left.enabled ? 'checked' : ''}/><span>Enabled</span></label>
      </div>
      <div class="bg-grid">
        ${number('Width', 'sidebars.left.width', sb.left.width, 120, 600, 10, 'px')}
        ${number('Sections', 'sidebars.left.sections', sb.left.sections, 0, 20)}
        ${select('Position', 'sidebars.left.position', sb.left.position, ['left','right'])}
        ${select('Display mode', 'sidebars.left.display', sb.left.display, UWM.DISPLAY_MODES)}
      </div>
      ${backgroundEditor('Left background', 'left', sb.left.background)}
      <div class="bg-toggles">
        ${checkbox('Collapsible (fold/unfold)', 'sidebars.left.collapsible', sb.left.collapsible)}
        ${checkbox('Auto-hide', 'sidebars.left.autoHide', sb.left.autoHide)}
        ${checkbox('Slide-out on click', 'sidebars.left.slideOut', sb.left.slideOut)}
        ${checkbox('Sticky', 'sidebars.left.sticky', sb.left.sticky)}
      </div>
      </div>
      <div class="bg-editor"><div class="bg-head"><strong>Right sidebar</strong>
        <label class="check-row inline"><input type="checkbox" class="ctrl-check" data-sidebar="right" data-spprop="enabled" ${sb.right.enabled ? 'checked' : ''}/><span>Enabled</span></label>
      </div>
      <div class="bg-grid">
        ${number('Width', 'sidebars.right.width', sb.right.width, 120, 600, 10, 'px')}
        ${number('Sections', 'sidebars.right.sections', sb.right.sections, 0, 20)}
        ${select('Position', 'sidebars.right.position', sb.right.position, ['left','right'])}
        ${select('Display mode', 'sidebars.right.display', sb.right.display, UWM.DISPLAY_MODES)}
      </div>
      ${backgroundEditor('Right background', 'right', sb.right.background)}
      <div class="bg-toggles">
        ${checkbox('Collapsible (fold/unfold)', 'sidebars.right.collapsible', sb.right.collapsible)}
        ${checkbox('Auto-hide', 'sidebars.right.autoHide', sb.right.autoHide)}
        ${checkbox('Slide-out on click', 'sidebars.right.slideOut', sb.right.slideOut)}
        ${checkbox('Sticky', 'sidebars.right.sticky', sb.right.sticky)}
      </div>
      </div>`, false);

    /* ---- 5. Footer ---- */
    const ft = c.footer;
    html += section('footer', '⑥ Footer', 'Footer structure and styling.',
      checkbox('Enable footer', 'footer.enabled', ft.enabled) +
      range('Number of columns', 'footer.columns', ft.columns, 1, 8, 1, 'cols') +
      number('Footer height', 'footer.height', ft.height, 80, 600, 4, 'px') +
      `<div class="field"><label class="field-label">Text color</label>
        <div class="color-row">
          <input type="color" class="ctrl-color" value="${esc(ft.textColor)}" data-bind="footer.textColor" />
          <input type="text" class="ctrl-hex" value="${esc(ft.textColor)}" data-bind="footer.textColor" maxlength="9" />
        </div></div>` +
      backgroundEditor('Footer background', 'footer', ft.background) +
      number('Number of sections', 'footer.sections', ft.sections, 0, 12) +
      checkbox('Social media links', 'footer.socialLinks', ft.socialLinks) +
      checkbox('Copyright section', 'footer.copyright', ft.copyright) +
      checkbox('Additional navigation', 'footer.additionalNav', ft.additionalNav) +
      checkbox('Sticky footer', 'footer.sticky', ft.sticky), false);

    /* ---- 6. Header ---- */
    const hd = c.header;
    html += section('header', '⑦ Header', 'Header structure and behavior.',
      number('Header height', 'header.height', hd.height, 40, 200, 2, 'px') +
      select('Logo position', 'header.logoPosition', hd.logoPosition, ['left','center','right']) +
      number('Logo size', 'header.logoSize', hd.logoSize, 16, 120, 2, 'px') +
      number('Number of header sections', 'header.sections', hd.sections, 1, 6) +
      checkbox('Search bar', 'header.searchBar', hd.searchBar) +
      checkbox('User menu', 'header.userMenu', hd.userMenu) +
      checkbox('Main navigation', 'header.mainNav', hd.mainNav) +
      backgroundEditor('Header background', 'header', hd.background) +
      checkbox('Sticky header', 'header.sticky', hd.sticky) +
      checkbox('Transparent header', 'header.transparent', hd.transparent), false);

    /* ---- 7. Design ---- */
    const dn = c.design;
    const layoutOpts = UWM.LAYOUT_VARIANTS.map(v => ({ value: v.id, label: v.name }));
    const themeOpts = UWM.COLOR_THEMES.map(v => ({ value: v.id, label: v.name }));
    html += section('design', '⑧ Design configuration', 'Pick a layout variant and color theme. You can still customize everything below.',
      `<div class="preset-grid">
        <div class="preset-block"><label class="field-label">Layout variant</label>
          <div class="preset-chips" id="layoutChips">
            ${UWM.LAYOUT_VARIANTS.map(v => `<button type="button" class="chip ${v.id === dn.layoutVariant ? 'active' : ''}" data-layout="${v.id}">${esc(v.name)}</button>`).join('')}
          </div>
        </div>
        <div class="preset-block"><label class="field-label">Color theme</label>
          <div class="preset-chips" id="themeChips">
            ${UWM.COLOR_THEMES.map(v => `<button type="button" class="chip ${v.id === dn.colorTheme ? 'active' : ''}" data-theme="${v.id}">${esc(v.name)}</button>`).join('')}
          </div>
        </div>
      </div>`, true);

    /* ---- 8. Additional modifications ---- */
    const ad = c.additional;
    const ty = ad.typography;
    const fs = ad.fontSizes;
    html += section('additional', '⑨ Additional modifications', 'Typography, components, spacing, animation and responsive behavior.',
      `<div class="sub-head">Typography</div>
      ${text('Font family', 'additional.typography.fontFamily', ty.fontFamily, 'Inter, system-ui, sans-serif')}
      ${number('Base font size', 'additional.typography.baseSize', ty.baseSize, 10, 28, 1, 'px')}
      ${select('Heading weight', 'additional.typography.headings', ty.headings, ['normal','semibold','bold'])}
      ${number('Line height', 'additional.typography.lineHeight', ty.lineHeight, 1, 2.4, 0.1)}
      <div class="sub-head">Font sizes</div>
      <div class="bg-grid">
        ${number('Body', 'additional.fontSizes.body', fs.body, 10, 28, 1, 'px')}
        ${number('Small', 'additional.fontSizes.small', fs.small, 10, 24, 1, 'px')}
        ${number('Large', 'additional.fontSizes.large', fs.large, 14, 40, 1, 'px')}
        ${number('Heading', 'additional.fontSizes.heading', fs.heading, 18, 72, 1, 'px')}
        ${number('Hero', 'additional.fontSizes.hero', fs.hero, 28, 120, 1, 'px')}
      </div>
      <div class="sub-head">Buttons</div>
      ${number('Radius', 'additional.buttons.radius', ad.buttons.radius, 0, 40, 1, 'px')}
      ${text('Padding', 'additional.buttons.padding', ad.buttons.padding, '10px 18px')}
      ${select('Variant', 'additional.buttons.variant', ad.buttons.variant, ['filled','outline','ghost'])}
      <div class="sub-head">Cards</div>
      ${number('Radius', 'additional.cards.radius', ad.cards.radius, 0, 40, 1, 'px')}
      ${number('Padding', 'additional.cards.padding', ad.cards.padding, 0, 60, 1, 'px')}
      ${checkbox('Shadow', 'additional.cards.shadow', ad.cards.shadow)}
      ${checkbox('Border', 'additional.cards.border', ad.cards.border)}
      <div class="sub-head">Borders & shadows</div>
      ${number('Border width', 'additional.borders.width', ad.borders.width, 0, 8, 1, 'px')}
      ${select('Border style', 'additional.borders.style', ad.borders.style, ['solid','dashed','dotted','none'])}
      ${`<div class="field"><label class="field-label">Border color</label><div class="color-row">
        <input type="color" class="ctrl-color" value="${esc(ad.borders.color)}" data-bind="additional.borders.color"/>
        <input type="text" class="ctrl-hex" value="${esc(ad.borders.color)}" data-bind="additional.borders.color" maxlength="9"/></div></div>`}
      ${checkbox('Enable shadows', 'additional.shadows.enabled', ad.shadows.enabled)}
      ${select('Shadow intensity', 'additional.shadows.intensity', ad.shadows.intensity, ['none','light','medium','strong'])}
      <div class="sub-head">Border radius</div>
      <div class="bg-grid">
        ${number('Small', 'additional.borderRadius.small', ad.borderRadius.small, 0, 40, 1, 'px')}
        ${number('Medium', 'additional.borderRadius.medium', ad.borderRadius.medium, 0, 40, 1, 'px')}
        ${number('Large', 'additional.borderRadius.large', ad.borderRadius.large, 0, 40, 1, 'px')}
        ${number('Pill', 'additional.borderRadius.pill', ad.borderRadius.pill, 0, 999, 1, 'px')}
      </div>
      <div class="sub-head">Images & content</div>
      ${select('Image proportions', 'additional.images.proportions', ad.images.proportions, ['16:9','4:3','1:1','3:2','21:9'])}
      ${select('Gallery layout', 'additional.images.galleryLayout', ad.images.galleryLayout, ['grid','masonry','carousel','list'])}
      ${number('Content spacing', 'additional.images.contentSpacing', ad.images.contentSpacing, 0, 80, 2, 'px')}
      <div class="sub-head">Animations & interactions</div>
      ${checkbox('Enable animations', 'additional.animations.enabled', ad.animations.enabled)}
      ${checkbox('Hover effects', 'additional.animations.hover', ad.animations.hover)}
      ${checkbox('Transitions', 'additional.animations.transitions', ad.animations.transitions)}
      <div class="sub-head">Responsive & navigation</div>
      ${select('Breakpoints', 'additional.responsive.breakpoints', ad.responsive.breakpoints, ['standard','compact','extended'])}
      ${checkbox('Mobile navigation', 'additional.responsive.mobileNav', ad.responsive.mobileNav)}
      ${checkbox('Desktop navigation', 'additional.responsive.desktopNav', ad.responsive.desktopNav)}`, false);

    /* ---- 9. Custom instructions ---- */
    html += section('custom', '⑩ Custom instructions', 'Describe any additional changes in plain text. These are appended verbatim to the generated prompt.',
      `<textarea id="b_additional.customInstructions" class="ctrl-textarea" rows="5" data-bind="additional.customInstructions" placeholder="e.g. Keep the existing hero image, change the footer copyright year to 2026, add a dark mode toggle…">${esc(c.additional.customInstructions)}</textarea>`, false);

    /* ---- 10. Modification mode ---- */
    const md = c.mode;
    html += section('mode', '⑪ Modification mode', 'Choose what the coding agent should change. Multiple modes can be combined.',
      checkbox('MODE 1 — Structure only', 'mode.structureOnly', md.structureOnly, 'Change structure, columns, menus, sidebars, header and footer only.') +
      checkbox('MODE 2 — Visual only', 'mode.visualOnly', md.visualOnly, 'Change colors, backgrounds, typography, spacing, borders, shadows and effects only.') +
      checkbox('MODE 3 — Full modification', 'mode.fullModification', md.fullModification, 'Apply both structural and visual modifications.') +
      `<p class="note" id="modeSummary"></p>`, true);

    /* ---- 11. Layout Editor (consolidated admin panel) ---- */
    html += section('editor', '⑫ Layout Editor', 'Consolidated control panel for the whole page structure: menu visibility, panel widths, header, columns, container and spacing.',
      `<div class="sub-head">Menu visibility</div>
      <div class="bg-toggles">
        ${checkbox('Top menu', 'menus.topHorizontal.enabled', c.menus.topHorizontal.enabled)}
        ${checkbox('Left menu', 'menus.leftVertical.enabled', c.menus.leftVertical.enabled)}
        ${checkbox('Right menu', 'menus.rightVertical.enabled', c.menus.rightVertical.enabled)}
        ${checkbox('Bottom menu', 'menus.bottomFixed.enabled', c.menus.bottomFixed.enabled)}
        ${checkbox('Footer', 'footer.enabled', c.footer.enabled)}
      </div>
      <div class="sub-head">Panel widths & header</div>
      <div class="bg-grid">
        ${number('Left sidebar width', 'sidebars.left.width', c.sidebars.left.width, 120, 600, 10, 'px')}
        ${number('Right sidebar width', 'sidebars.right.width', c.sidebars.right.width, 120, 600, 10, 'px')}
        ${number('Header height', 'header.height', c.header.height, 40, 200, 2, 'px')}
        ${number('Footer height', 'footer.height', c.footer.height, 80, 600, 4, 'px')}
      </div>
      <div class="sub-head">Columns & container</div>
      <div class="bg-grid">
        ${select('Columns — desktop', 'mainLayout.columns', c.mainLayout.columns, UWM.COLUMN_OPTIONS)}
        ${select('Columns — tablet', 'mainLayout.columnsTablet', c.mainLayout.columnsTablet, UWM.COLUMN_OPTIONS)}
        ${select('Columns — mobile', 'mainLayout.columnsMobile', c.mainLayout.columnsMobile, UWM.COLUMN_OPTIONS)}
        ${select('Column ratio', 'mainLayout.columnRatio', c.mainLayout.columnRatio, UWM.COLUMN_RATIOS)}
        ${number('Column gap', 'mainLayout.columnGap', c.mainLayout.columnGap, 0, 80, 2, 'px')}
        ${select('Container width', 'mainLayout.mainContentWidth', c.mainLayout.mainContentWidth, ['container','wide','full'])}
        ${number('Max content width', 'mainLayout.maxContentWidth', c.mainLayout.maxContentWidth, 400, 2400, 10, 'px')}
        ${select('Content alignment', 'mainLayout.mainContentAlignment', c.mainLayout.mainContentAlignment, ['start','center','end','stretch'])}
      </div>
      <div class="sub-head">Spacing & visibility</div>
      <div class="bg-grid">
        ${number('Container spacing', 'mainLayout.containerSpacing', c.mainLayout.containerSpacing, 0, 80, 2, 'px')}
        ${number('Internal spacing', 'mainLayout.internalSpacing', c.mainLayout.internalSpacing, 0, 80, 2, 'px')}
        ${number('External spacing', 'mainLayout.externalSpacing', c.mainLayout.externalSpacing, 0, 120, 2, 'px')}
        ${select('Sidebar position', 'mainLayout.sidebarPosition', c.mainLayout.sidebarPosition, ['left','right','both','none'])}
      </div>`, true);

    container.innerHTML = html;
    updateModeSummary();
  }

  function updateModeSummary() {
    const el = document.getElementById('modeSummary');
    if (!el) return;
    const m = UWM.config.mode;
    const on = [];
    if (m.structureOnly) on.push('Structure only');
    if (m.visualOnly) on.push('Visual only');
    if (m.fullModification) on.push('Full modification');
    el.textContent = on.length ? 'Active: ' + on.join(' + ') : 'No mode selected — the prompt will not instruct any changes.';
  }

  /* ---- delegated input handling ---------------------------------------- */
  function setByPath(obj, path, value) {
    const parts = path.split('.');
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = value;
  }

  function bindControls(root) {
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    // chip selection (layout / theme)
    root.addEventListener('click', onChip);
  }

  function onInput(e) {
    const t = e.target;
    const c = UWM.config;

    // generic path binding
    if (t.dataset.bind) {
      const path = t.dataset.bind;
      let val;
      if (t.type === 'checkbox') val = t.checked;
      else if (t.type === 'number' || t.type === 'range') val = t.value === '' ? 0 : Number(t.value);
      else if (t.tagName === 'SELECT' && /^\d+$/.test(t.value)) val = Number(t.value);
      else val = t.value;
      setByPath(c, path, val);
      // sync range label
      const rv = document.querySelector('[data-rangefor="' + CSS.escape(path) + '"]');
      if (rv && t.type === 'range') rv.textContent = val;
      afterChange();
      return;
    }

    // background binding
    if (t.dataset.bg) {
      const key = t.dataset.bg;
      const prop = t.dataset.bgprop;
      const bg = c.backgrounds[key];
      if (!bg) return;
      if (prop === 'gradientStops') {
        const idx = Number(t.dataset.index || 0);
        const v = normalizeHex(t.value);
        bg.gradientStops[idx] = v;
        // sync sibling input
        const sib = root().querySelector(`[data-bg="${CSS.escape(key)}"][data-bgprop="gradientStops"][data-index="${idx}"]`);
        if (sib && sib !== t && sib.value !== v) {
          sib.value = v;
        }
      } else {
        const v = normalizeHex(t.value);
        bg[prop] = v;
        const sib = root().querySelector(`[data-bg="${CSS.escape(key)}"][data-bgprop="${CSS.escape(prop)}"]`);
        if (sib && sib !== t && sib.value !== v) sib.value = v;
      }
      // toggles that change visibility
      if (prop === 'gradient' || prop === 'transparent') toggleGradientUI(key, bg);
      afterChange();
      return;
    }

    // menu binding
    if (t.dataset.menu) {
      const key = t.dataset.menu;
      const prop = t.dataset.mprop;
      c.menus[key][prop] = (t.type === 'checkbox') ? t.checked : (t.type === 'number' ? Number(t.value) : t.value);
      afterChange();
      return;
    }

    // sidebar binding
    if (t.dataset.sidebar) {
      const key = t.dataset.sidebar;
      const prop = t.dataset.spprop;
      c.sidebars[key][prop] = (t.type === 'checkbox') ? t.checked : (t.type === 'number' ? Number(t.value) : t.value);
      afterChange();
      return;
    }
  }

  function root() { return document.getElementById('configPanel'); }

  function onChip(e) {
    const t = e.target.closest('[data-layout],[data-theme]');
    if (!t) return;
    const c = UWM.config;
    if (t.dataset.layout) {
      c.design.layoutVariant = t.dataset.layout;
      document.querySelectorAll('#layoutChips .chip').forEach(b => b.classList.toggle('active', b === t));
      // layout variant can suggest a column count, but only if user hasn't customized? keep explicit.
      const v = UWM.getLayout(t.dataset.layout);
      setByPath(c, 'mainLayout.columns', v.columns);
      syncControl('mainLayout.columns', v.columns);
    } else if (t.dataset.theme) {
      c.design.colorTheme = t.dataset.theme;
      document.querySelectorAll('#themeChips .chip').forEach(b => b.classList.toggle('active', b === t));
    }
    afterChange();
  }

  function syncControl(path, val) {
    const el = document.querySelector(`[data-bind="${CSS.escape(path)}"]`);
    if (el) { el.value = val; }
    const rv = document.querySelector('[data-rangefor="' + CSS.escape(path) + '"]');
    if (rv) rv.textContent = val;
  }

  function normalizeHex(v) {
    v = (v || '').trim();
    if (v && !/^#?[0-9a-fA-F]{6}$/.test(v)) {
      // allow 3-digit
      if (/^#?[0-9a-fA-F]{3}$/.test(v)) {
        v = '#' + v.slice(-1) + v.slice(-2, -1) + v.slice(-2, -1);
      }
    }
    if (/^[0-9a-fA-F]{6}$/.test(v)) v = '#' + v;
    return v;
  }

  function toggleGradientUI(key, bg) {
    const ed = root().querySelector(`[data-bgeditor="${CSS.escape(key)}"] .bg-grad`);
    if (ed) ed.classList.toggle('hidden', !bg.gradient);
  }

  function afterChange() {
    UWM.refresh();
  }

  UWM.controls = { render, bindControls, updateModeSummary, setByPath };
})(window);
