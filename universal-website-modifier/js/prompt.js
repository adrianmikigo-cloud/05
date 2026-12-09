/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — prompt generator
 * Builds a complete, professional, project-specific modification prompt
 * from the live configuration. Disabled options are omitted so the
 * coding agent is never told to implement something that was switched off.
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});

  function fmtBg(label, b) {
    if (!b) return '';
    if (b.transparent) return `${label}: transparent`;
    if (b.gradient) {
      const s = b.gradientStops || [b.color, '#000000'];
      const type = b.gradientType === 'radial' ? 'radial gradient' : 'linear gradient';
      return `${label}: ${type} from ${s[0]} to ${s[1]}`;
    }
    return `${label}: ${b.color}`;
  }

  function fmtMenu(label, m) {
    if (!m || !m.enabled) return null;
    const parts = [`${label} (ENABLED)`];
    parts.push(`position: ${m.position}, positioning: ${m.positioning}`);
    parts.push(`items: ${m.items}, width: ${m.width}, height: ${m.height}px`);
    parts.push(`background: ${m.bgColor}, text: ${m.textColor}, active item: ${m.activeColor}`);
    parts.push(`font size: ${m.fontSize}px, border radius: ${m.radius}px`);
    parts.push(`display mode: ${m.display}`);
    if (m.collapsible) parts.push('collapsible (fold/unfold)');
    if (m.autoHide) parts.push('auto-hide');
    if (m.slideOut) parts.push('slide-out on click');
    if (m.hover) parts.push('hover effects: yes');
    if (m.borders) parts.push('borders: yes');
    return parts.join(', ');
  }

  function fmtSidebar(label, s) {
    if (!s || !s.enabled) return null;
    const parts = [`${label}: ENABLED, width ${s.width}px, ${s.sections} sections, position ${s.position}, ${s.sticky ? 'sticky' : 'non-sticky'}, display: ${s.display}, background ${UWM.resolveBackground(s.background)}`];
    if (s.collapsible) parts.push('collapsible (fold/unfold)');
    if (s.autoHide) parts.push('auto-hide');
    if (s.slideOut) parts.push('slide-out on click');
    return parts.join(', ');
  }

  function generate() {
    const c = UWM.config;
    const P = [];
    const mode = c.mode;
    const doStructure = mode.structureOnly || mode.fullModification;
    const doVisual = mode.visualOnly || mode.fullModification;
    const modeLine = (mode.structureOnly && mode.visualOnly && mode.fullModification)
      ? 'Apply BOTH structural and visual modifications (MODE 3 Full + explicit structure/visual selections).'
      : (mode.fullModification ? 'Apply FULL modification: both structural and visual changes (MODE 3).'
        : (mode.structureOnly && mode.visualOnly ? 'Apply BOTH structure-only and visual-only changes.'
          : (mode.structureOnly ? 'Apply STRUCTURE-ONLY modifications (MODE 1). Do not change visual styling beyond what structure requires.'
            : (mode.visualOnly ? 'Apply VISUAL-ONLY modifications (MODE 2). Do not change page structure.'
              : 'NO modification mode is selected. Do NOT change anything; only report the current state of the project.'))));

    /* ---------- header ---------- */
    P.push('# UNIVERSAL WEBSITE MODIFIER — MODIFICATION REQUEST');
    P.push('');
    P.push('You are a senior front-end developer. Modify an EXISTING website project according to the configuration below. This is a modification of an existing project — NOT a build from scratch. Preserve everything that already works.');
    P.push('');
    P.push('## 0. MODIFICATION MODE');
    P.push(modeLine);
    P.push('');

    /* ---------- project context ---------- */
    P.push('## 1. PROJECT CONTEXT (GitHub)');
    P.push(`- GitHub repository: ${c.project.repo}`);
    if (c.project.branch) P.push(`- Branch: ${c.project.branch}`);
    if (c.project.projectDirectory) P.push(`- Project directory: ${c.project.projectDirectory}`);
    if (c.project.subdirectory) P.push(`- Selected subdirectory: ${c.project.subdirectory}`);
    if (c.project.selectedPaths && c.project.selectedPaths.length) P.push(`- Additional selected paths: ${c.project.selectedPaths.join(', ')}`);
    P.push(`- Files discovered in scope: ${c.project.fileCount || 0}`);
    P.push('');
    P.push('### Existing project structure');
    if (c.project.structure && c.project.structure.length) {
      // show a condensed tree (dirs + key files)
      const dirs = c.project.structure.filter(s => s.type === 'dir');
      const files = c.project.structure.filter(s => s.type === 'file');
      P.push('```');
      if (dirs.length) P.push('Directories:');
      dirs.slice(0, 80).forEach(d => P.push('  ' + d.path));
      P.push('');
      if (files.length) P.push(`Files (${files.length} total, sample shown):`);
      files.slice(0, 60).forEach(f => P.push('  ' + f.path));
      if (files.length > 60) P.push(`  … and ${files.length - 60} more files`);
      P.push('```');
    } else {
      P.push('_No repository structure was loaded. Inspect the repository yourself before making changes and list the relevant files you find._');
    }
    P.push('');

    /* ---------- current architecture ---------- */
    P.push('## 2. CURRENT WEBSITE ARCHITECTURE');
    P.push('Before changing anything, inspect the project and document:');
    P.push('- The HTML entry points (e.g. index.html and any page templates).');
    P.push('- The CSS architecture (stylesheets, framework, CSS variables, preprocessor if any).');
    P.push('- The JavaScript architecture (scripts, components, framework, build step if any).');
    P.push('- Existing component structure (header, navigation, sidebars, content, footer).');
    P.push('- Existing assets (images, fonts, icons) and how they are referenced.');
    P.push('- Existing links, integrations, and external dependencies.');
    P.push('Work within the project\'s existing patterns and conventions.');
    P.push('');

    /* ---------- structural changes ---------- */
    if (doStructure) {
      P.push('## 3. REQUESTED STRUCTURAL CHANGES');
      const ml = c.mainLayout;
      const lv = UWM.getLayout(c.design.layoutVariant);
      P.push(`### 3.1 Layout system`);
      P.push(`- Layout variant: ${lv.name} (${lv.id}). Implement this exact page structure.`);
      P.push(`- Columns — desktop: ${ml.columns}; tablet: ${ml.columnsTablet}; mobile: ${ml.columnsMobile}. The grid must support these counts per breakpoint.`);
      P.push(`- Column ratio: ${ml.columnRatio}. Column gap: ${ml.columnGap}px.`);
      P.push(`- Main content width: ${ml.mainContentWidth}. Maximum content width: ${ml.maxContentWidth}px.`);
      P.push(`- Sidebar position: ${ml.sidebarPosition}. Sidebar width: ${ml.sidebarWidth}px.`);
      P.push(`- Main content alignment: ${ml.mainContentAlignment}. Grid layout system: ${ml.gridLayout}.`);
      P.push(`- Responsive layout: ${ml.responsiveLayout ? 'required' : 'not required'}.`);
      P.push(`- Container spacing: ${ml.containerSpacing}px, internal spacing: ${ml.internalSpacing}px, external spacing: ${ml.externalSpacing}px.`);
      P.push('');

      P.push(`### 3.1b Menu & navigation system`);
      P.push('Build a flexible navigation system with these menus, each independently configurable:');
      P.push('- Top main navigation (Top Navigation).');
      P.push('- Left sidebar menu (Left Sidebar) — positioned at the left screen edge.');
      P.push('- Right sidebar menu (Right Sidebar) — positioned at the right screen edge.');
      P.push('- Bottom navigation (Bottom Navigation).');
      P.push('- Footer navigation (Footer Navigation).');
      P.push('Sidebar menus must sit at the screen edges and support: fold/unfold (collapsible), icon-only display, icons with labels, adjustable width, positioning (fixed/sticky/static), auto-hide, slide-out on click, and independent enable/disable of the left and right panels.');
      P.push('');

      const menus = [];
      [['topHorizontal','Top horizontal menu'],['leftVertical','Left vertical menu'],['rightVertical','Right vertical menu'],
       ['bottomFixed','Bottom fixed menu'],['secondary','Secondary menu'],['mobile','Mobile menu']]
        .forEach(([k, l]) => { const s = fmtMenu(l, c.menus[k]); if (s) menus.push(s); });
      P.push('### 3.2 Menus');
      if (menus.length) menus.forEach(m => P.push('- ' + m));
      else P.push('- No menus are enabled; leave existing menus as they are.');
      P.push('');

      const sbs = [];
      const ls = fmtSidebar('Left sidebar', c.sidebars.left); if (ls) sbs.push(ls);
      const rs = fmtSidebar('Right sidebar', c.sidebars.right); if (rs) sbs.push(rs);
      P.push('### 3.3 Sidebars');
      if (sbs.length) sbs.forEach(s => P.push('- ' + s));
      else P.push('- No sidebars are enabled; remove or leave sidebars as appropriate without breaking existing content.');
      P.push('');

      const ft = c.footer;
      P.push('### 3.4 Footer');
      if (ft.enabled) {
        P.push(`- Footer: ENABLED, ${ft.columns} columns, height ${ft.height}px, ${ft.sections} sections.`);
        P.push(`- Footer text color: ${ft.textColor}.`);
        if (ft.socialLinks) P.push('- Include social media links.');
        if (ft.copyright) P.push('- Include a copyright section.');
        if (ft.additionalNav) P.push('- Include additional navigation.');
        P.push(`- Sticky footer: ${ft.sticky ? 'yes' : 'no'}.`);
      } else {
        P.push('- Footer: DISABLED. Remove the footer or leave it untouched per existing content; do not build a new footer.');
      }
      P.push('');

      const hd = c.header;
      P.push('### 3.5 Header');
      P.push(`- Header height: ${hd.height}px.`);
      P.push(`- Logo position: ${hd.logoPosition}, logo size: ${hd.logoSize}px.`);
      P.push(`- Header sections: ${hd.sections}.`);
      P.push(`- Search bar: ${hd.searchBar ? 'include' : 'omit'}.`);
      P.push(`- User menu: ${hd.userMenu ? 'include' : 'omit'}.`);
      P.push(`- Main navigation: ${hd.mainNav ? 'include' : 'omit'}.`);
      P.push(`- Sticky header: ${hd.sticky ? 'yes' : 'no'}.`);
      P.push(`- Transparent header: ${hd.transparent ? 'yes' : 'no'}.`);
      P.push('');
    } else {
      P.push('## 3. REQUESTED STRUCTURAL CHANGES');
      P.push('_Structure-only changes are OFF for this run. Do not alter the page structure (columns, menus, sidebars, header layout, footer layout). Only apply the visual changes below._');
      P.push('');
    }

    /* ---------- visual changes ---------- */
    if (doVisual) {
      P.push(`## ${doStructure ? 4 : 3}. REQUESTED VISUAL CHANGES`);
      const theme = UWM.getTheme(c.design.colorTheme);
      P.push(`### ${doStructure ? '4.1' : '3.1'} Color theme`);
      P.push(`- Color theme: ${theme.name} (${theme.id}). Apply this palette consistently across the site.`);
      P.push(`- Theme background: ${theme.bg}, surface: ${theme.surface}, text: ${theme.text}, muted: ${theme.muted}, accent: ${theme.accent}, border: ${theme.border}.`);
      P.push('');

      P.push(`### ${doStructure ? '4.2' : '3.2'} Backgrounds`);
      Object.keys(c.backgrounds).forEach(k => {
        const lbl = k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, ' $1');
        P.push('- ' + fmtBg(lbl, c.backgrounds[k]));
      });
      P.push('');

      const ad = c.additional;
      const ty = ad.typography;
      P.push(`### ${doStructure ? '4.3' : '3.3'} Typography`);
      P.push(`- Font family: ${ty.fontFamily}.`);
      P.push(`- Base font size: ${ty.baseSize}px, line height: ${ty.lineHeight}.`);
      P.push(`- Heading weight: ${ty.headings}.`);
      P.push(`- Body ${ad.fontSizes.body}px, small ${ad.fontSizes.small}px, large ${ad.fontSizes.large}px, heading ${ad.fontSizes.heading}px, hero ${ad.fontSizes.hero}px.`);
      P.push('');

      P.push(`### ${doStructure ? '4.4' : '3.4'} Components`);
      P.push(`- Buttons: radius ${ad.buttons.radius}px, padding ${ad.buttons.padding}, variant ${ad.buttons.variant}.`);
      P.push(`- Cards: radius ${ad.cards.radius}px, padding ${ad.cards.padding}px, shadow ${ad.cards.shadow ? 'on' : 'off'}, border ${ad.cards.border ? 'on' : 'off'}.`);
      P.push(`- Borders: width ${ad.borders.width}px, style ${ad.borders.style}, color ${ad.borders.color}.`);
      P.push(`- Shadows: ${ad.shadows.enabled ? 'enabled, intensity ' + ad.shadows.intensity : 'disabled'}.`);
      P.push(`- Border radius scale: small ${ad.borderRadius.small}px, medium ${ad.borderRadius.medium}px, large ${ad.borderRadius.large}px, pill ${ad.borderRadius.pill}px.`);
      P.push('');

      P.push(`### ${doStructure ? '4.5' : '3.5'} Images, spacing & animation`);
      P.push(`- Image proportions: ${ad.images.proportions}; gallery layout: ${ad.images.galleryLayout}; content spacing: ${ad.images.contentSpacing}px.`);
      P.push(`- Animations: ${ad.animations.enabled ? 'enabled' : 'disabled'}; hover effects: ${ad.animations.hover ? 'on' : 'off'}; transitions: ${ad.animations.transitions ? 'on' : 'off'}.`);
      P.push('');
    } else {
      P.push(`## ${doStructure ? 4 : 3}. REQUESTED VISUAL CHANGES`);
      P.push('_Visual-only changes are OFF for this run. Do not change colors, backgrounds, typography, spacing, borders, shadows or visual effects. Only apply the structural changes above._');
      P.push('');
    }

    /* ---------- responsive ---------- */
    const sectionNum = doStructure && doVisual ? 5 : (doStructure ? 4 : 4);
    P.push(`## ${sectionNum}. RESPONSIVE REQUIREMENTS`);
    const ad = c.additional;
    const ml = c.mainLayout;
    P.push(`- Breakpoints: ${ad.responsive.breakpoints}.`);
    P.push(`- Column counts per breakpoint — desktop: ${ml.columns}, tablet: ${ml.columnsTablet}, mobile: ${ml.columnsMobile}. Reduce columns automatically on smaller screens.`);
    P.push(`- Desktop: show both left and right sidebars simultaneously, use the full available width, auto-fit columns.`);
    P.push(`- Tablet: sidebars may become slide-out panels that appear on demand; reduce the column count.`);
    P.push(`- Mobile: sidebars hidden by default and slide out from the screen edge on tap; optional bottom navigation; content must be readable with no horizontal scrolling.`);
    P.push(`- Mobile navigation: ${ad.responsive.mobileNav ? 'required' : 'not required'}. Desktop navigation: ${ad.responsive.desktopNav ? 'required' : 'not required'}.`);
    P.push(`- The layout must remain fully responsive across desktop, tablet and mobile. Respect the configured column counts and collapse sidebars/menus appropriately on small screens.`);
    P.push('');

    /* ---------- additional instructions ---------- */
    P.push(`## ${sectionNum + 1}. ADDITIONAL INSTRUCTIONS`);
    if (c.additional.customInstructions && c.additional.customInstructions.trim()) {
      P.push('The user added the following specific instructions — follow them exactly:');
      P.push('');
      P.push('> ' + c.additional.customInstructions.trim().split('\n').join('\n> '));
    } else {
      P.push('_The user did not add any additional custom instructions._');
    }
    P.push('');

    /* ---------- implementation ---------- */
    P.push(`## ${sectionNum + 2}. IMPLEMENTATION INSTRUCTIONS`);
    P.push('1. First inspect the existing project and understand its current architecture.');
    P.push('2. Identify the relevant HTML, CSS, JS and component files that need to change.');
    P.push('3. Preserve all existing content and functionality — do not remove or break working features.');
    P.push('4. Modify ONLY the selected project/directory. Never touch unrelated projects or files outside the selected scope.');
    P.push('5. Avoid unnecessary rewriting. Make the smallest change that achieves the requested result.');
    P.push('6. Reuse existing assets, styles, components and patterns wherever possible.');
    P.push('7. Preserve all existing links, integrations and external dependencies.');
    P.push('8. Implement the requested structural and/or visual changes per the mode selected above.');
    P.push('9. Avoid creating duplicate files; edit existing files in place.');
    P.push('10. Keep the code clean, consistent with the project\'s existing style, and well-organized.');
    P.push('');

    /* ---------- quality control ---------- */
    P.push(`## ${sectionNum + 3}. QUALITY CONTROL REQUIREMENTS`);
    P.push('- Test the result in a local preview before considering the task done.');
    P.push('- Test all 8 layout variants and every column-count option (1, 2, 3, 4, 5, 6, 8, 12).');
    P.push('- Check mobile responsiveness on at least phone and tablet widths.');
    P.push('- Check for conflicts between menus, panel height/width issues, scrolling problems and overlapping elements.');
    P.push('- Check the browser console for errors and fix any that you introduced.');
    P.push('- Verify that all existing functionality still works (navigation, links, interactions, forms).');
    P.push('- Verify that all toggles actually work and no dead buttons exist.');
    P.push('- Verify that existing content is preserved and nothing was lost or duplicated.');
    P.push('- Confirm the final layout matches the requested column count, sidebars, menus, header and footer.');
    P.push('');

    /* ---------- testing & deployment ---------- */
    P.push(`## ${sectionNum + 4}. TESTING & DEPLOYMENT`);
    P.push('- Run through every affected page and confirm the visual and structural changes are applied.');
    P.push('- Test all breakpoints and interactive states (hover, active, focus, mobile menu).');
    P.push('- Ensure no console errors and no broken assets or links.');
    P.push('- If the project uses a build step, run it and confirm it succeeds.');
    P.push('- Provide a clear summary of the files you changed and the changes you made.');
    P.push('- Do NOT commit, push, or deploy automatically. Present the changes for review first.');
    P.push('');
    P.push('## SAFETY');
    P.push(`- Work only within: ${c.project.projectDirectory || c.project.repo}.`);
    P.push('- Never delete existing files without explicit authorization.');
    P.push('- Never overwrite unrelated projects or files outside the selected scope.');
    P.push('- No automatic commits, pushes, or deployments.');
    P.push('');
    P.push('---');
    P.push(`Generated by UNIVERSAL WEBSITE MODIFIER on ${new Date().toISOString()}.`);

    return P.join('\n');
  }

  UWM.prompt = { generate };
})(window);
