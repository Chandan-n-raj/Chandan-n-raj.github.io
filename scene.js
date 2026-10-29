import { portfolioData } from './portfolio-data.js';
import { initializeCinematicExperience } from './cosmic-experience.js';

document.documentElement.classList.add('js');

const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const nav = byId('site-nav');
const menuToggle = document.querySelector('.menu-toggle');

function applyTheme(theme, persist = false) {
    document.body.dataset.theme = theme;
    byId('theme-toggle')?.setAttribute('aria-pressed', String(theme === 'light'));
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
        'content',
        theme === 'light' ? '#f4f6fb' : '#07090f'
    );

    if (!persist) return;
    try {
        window.localStorage.setItem('portfolio-theme', theme);
    } catch (error) {
        console.warn('The selected theme could not be saved for future visits.', error);
    }
}

function setupTheme() {
    let theme = 'dark';
    try {
        if (window.localStorage.getItem('portfolio-theme') === 'light') theme = 'light';
    } catch (error) {
        console.warn('The saved theme could not be read; using the default dark theme.', error);
    }

    applyTheme(theme);
    byId('theme-toggle')?.addEventListener('click', () => {
        applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
}

function addListItems(list, items) {
    items.forEach((item) => {
        const entry = document.createElement('li');
        entry.textContent = item;
        list.append(entry);
    });
}

function populatePortfolio() {
    byId('professional-summary').textContent = portfolioData.summary;
    byId('earlier-background').textContent = portfolioData.earlierIntroduction.background;
    byId('earlier-focus').textContent = portfolioData.earlierIntroduction.focus;

    byId('education-year').textContent = portfolioData.education.year;
    byId('education-degree').textContent = portfolioData.education.degree;
    byId('education-institution').textContent = portfolioData.education.institution;
    addListItems(byId('coursework-list'), portfolioData.education.coursework);
    addListItems(byId('certification-list'), portfolioData.certifications);
    populateSkills();
    byId('additional-skills').textContent = portfolioData.additionalSkills.join(' · ');

    const role = portfolioData.experience;
    byId('experience-role').textContent = role.title;
    byId('experience-company').textContent = role.company;
    byId('experience-duration').textContent = role.duration;
    byId('experience-location').textContent = role.location;
    addListItems(byId('experience-responsibilities'), role.responsibilities);
    addListItems(byId('experience-notes'), role.originalPortfolioNotes);

    populateProjects();

    const email = portfolioData.contact.email;
    const emailLink = byId('email-link');
    emailLink.href = 'mailto:' + email;
    emailLink.textContent = email;
    [
        { label: 'LinkedIn', href: portfolioData.contact.linkedin },
        { label: 'GitHub', href: portfolioData.contact.github },
        { label: 'LeetCode', href: portfolioData.contact.leetcode }
    ].forEach((profile) => {
        const link = document.createElement('a');
        link.href = profile.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = profile.label + ' ↗';
        byId('social-links').append(link);
    });
}

function populateProjects() {
    const projects = portfolioData.projects;
    const nodes = byId('project-nodes');
    let transitionFrame = 0;
    const projectIllustrations = [
        '<div class="art-url"><span class="art-url-orbit"></span><span class="art-url-link art-url-link-long">https://example.com/a-long-address</span><span class="art-url-arrow" aria-hidden="true">↓</span><span class="art-url-link art-url-link-short">short / link</span><span class="art-url-caption">LONG URL <i></i> SHORT URL</span></div>',
        '<div class="art-vote"><div class="art-vote-paper"><span class="art-vote-label">BALLOT</span><span class="art-vote-title">Make your choice</span><span class="art-vote-option"><i></i><b></b></span><span class="art-vote-option"><i></i><b></b></span><span class="art-vote-option"><i></i><b></b></span><span class="art-vote-foot"></span></div><div class="art-vote-seal">✓</div><span class="art-vote-caption">A considered choice</span></div>',
        '<div class="art-parking"><span class="art-parking-lane"></span><span class="art-parking-slot art-parking-slot-one"><b>P</b></span><span class="art-parking-slot art-parking-slot-two"><i></i><b>P</b></span><span class="art-parking-slot art-parking-slot-three"><b>P</b></span><span class="art-parking-car"><i></i><b></b></span><span class="art-parking-caption">SPACE / ARRIVAL / ORDER</span></div>',
        '<div class="art-convert"><span class="art-convert-ring art-convert-ring-one"></span><span class="art-convert-ring art-convert-ring-two"></span><span class="art-convert-center"><b>km</b><i>↔</i><b>mi</b></span><span class="art-convert-point art-convert-point-one">01</span><span class="art-convert-point art-convert-point-two">02</span><span class="art-convert-caption">ONE VALUE · MANY MEASURES</span></div>',
        '<div class="art-todo"><span class="art-todo-sheet"><b>Today</b><i class="is-checked">✓<span></span></i><i> <span></span></i><i class="is-checked">✓<span></span></i><i><span></span></i><small>small steps, in order</small></span><span class="art-todo-orbit art-todo-orbit-one"></span><span class="art-todo-orbit art-todo-orbit-two"></span></div>'
    ];

    function selectProject(index, focus = false) {
        const project = projects[index];
        if (!project) return;
        const buttons = nodes.querySelectorAll('button');
        buttons.forEach((button, buttonIndex) => {
            button.setAttribute('aria-pressed', String(buttonIndex === index));
        });
        byId('project-position').textContent =
            'PROJECT ' + String(index + 1).padStart(2, '0') + ' / ' + String(projects.length).padStart(2, '0');
        byId('project-name').textContent = project.name.trim();
        byId('project-description').textContent = project.description;
        const art = byId('project-art');
        art.dataset.projectStyle = String(index);
        art.innerHTML = projectIllustrations[index];
        const content = byId('project-content');
        art.classList.remove('is-changing');
        content.classList.remove('is-changing');
        if (transitionFrame) window.cancelAnimationFrame(transitionFrame);
        transitionFrame = window.requestAnimationFrame(() => {
            art.classList.add('is-changing');
            content.classList.add('is-changing');
            transitionFrame = 0;
        });

        const technologies = byId('project-tech');
        technologies.replaceChildren();
        project.tech.split(',').forEach((technology) => {
            const tag = document.createElement('span');
            tag.textContent = technology.trim();
            technologies.append(tag);
        });

        const additionalDetails = byId('project-additional');
        additionalDetails.hidden = !project.additionalDescription;
        additionalDetails.open = false;
        byId('project-additional-description').textContent = project.additionalDescription || '';

        if (focus) buttons[index]?.focus();
        window.dispatchEvent(new CustomEvent('portfolio:project-selected', { detail: { index } }));
    }

    projects.forEach((project, index) => {
        const button = document.createElement('button');
        button.className = 'project-choice';
        button.type = 'button';
        button.setAttribute('aria-label', 'Show project ' + project.name.trim());
        button.setAttribute('aria-pressed', String(index === 0));
        button.dataset.projectIndex = String(index);
        button.style.setProperty('--choice-index', String(index));
        const number = document.createElement('span');
        number.className = 'project-choice-number';
        number.textContent = String(index + 1).padStart(2, '0');
        const name = document.createElement('span');
        name.className = 'project-choice-name';
        name.textContent = project.name.trim();
        const arrow = document.createElement('span');
        arrow.className = 'project-choice-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '↗';
        button.append(number, name, arrow);
        button.addEventListener('click', () => selectProject(index));
        button.addEventListener('focus', () => selectProject(index));
        button.addEventListener('keydown', (event) => {
            const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1
                : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1
                    : 0;
            if (!direction) return;
            event.preventDefault();
            const nextIndex = (index + direction + projects.length) % projects.length;
            selectProject(nextIndex, true);
        });
        nodes.append(button);
    });
    selectProject(0);
}

function populateSkills() {
    const categories = byId('skill-categories');
    const displayName = byId('skill-category-name');
    const items = byId('skill-items');
    let transitionFrame = 0;

    function selectCategory(index) {
        const category = portfolioData.skills[index];
        if (!category) return;
        categories.querySelectorAll('button').forEach((button, buttonIndex) => {
            button.setAttribute('aria-pressed', String(buttonIndex === index));
        });
        displayName.textContent = category.category;
        const display = byId('skill-display');
        display.classList.remove('is-changing');
        if (transitionFrame) window.cancelAnimationFrame(transitionFrame);
        transitionFrame = window.requestAnimationFrame(() => {
            display.classList.add('is-changing');
            transitionFrame = 0;
        });
        items.replaceChildren();
        category.items.forEach((skill, skillIndex) => {
            const item = document.createElement('span');
            item.className = 'technology-item';
            item.style.setProperty('--item-index', String(skillIndex));
            item.textContent = skill;
            items.append(item);
        });
    }

    portfolioData.skills.forEach((category, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'technology-category';
        button.setAttribute('aria-pressed', String(index === 0));
        button.textContent = category.category;
        button.addEventListener('click', () => selectCategory(index));
        button.addEventListener('focus', () => selectCategory(index));
        button.addEventListener('keydown', (event) => {
            const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1
                : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1
                    : 0;
            if (!direction) return;
            event.preventDefault();
            const nextIndex = (index + direction + portfolioData.skills.length) % portfolioData.skills.length;
            selectCategory(nextIndex);
            categories.querySelectorAll('button')[nextIndex]?.focus();
        });
        categories.append(button);
    });
    selectCategory(0);
}

function setupNavigation() {
    if (!nav || !menuToggle) return;

    const closeMenu = () => {
        nav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.setAttribute('aria-label', 'Open navigation');
    };

    menuToggle.addEventListener('click', () => {
        const open = menuToggle.getAttribute('aria-expanded') !== 'true';
        nav.classList.toggle('is-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    });
    nav.addEventListener('click', (event) => {
        if (event.target instanceof HTMLAnchorElement) closeMenu();
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && nav.classList.contains('is-open')) {
            closeMenu();
            menuToggle.focus();
        }
    });
}

function revealWithoutMotion() {
    if (!reducedMotion.matches && !document.hidden) return;
    document.querySelectorAll('[data-reveal]').forEach((item) => item.classList.add('is-visible'));
}

function setupCursor() {
    const cursor = byId('cursor-orbit');
    if (!cursor || !window.matchMedia('(pointer: fine)').matches || reducedMotion.matches || !window.gsap) {
        cursor?.remove();
        return;
    }
    const moveX = window.gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power2.out' });
    const moveY = window.gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power2.out' });
    window.addEventListener('pointermove', (event) => {
        moveX(event.clientX);
        moveY(event.clientY);
        cursor.classList.add('is-visible');
    }, { passive: true });
    document.querySelectorAll('a, button, summary').forEach((element) => {
        element.addEventListener('pointerenter', () => cursor.classList.add('is-over-control'));
        element.addEventListener('pointerleave', () => cursor.classList.remove('is-over-control'));
    });
}

function setupMotionInteractions() {
    if (reducedMotion.matches || !window.matchMedia('(pointer: fine)').matches) return;

    const hero = document.querySelector('.hero');
    let heroFrame = 0;
    let heroTargetX = 0;
    let heroTargetY = 0;
    const updateHeroParallax = () => {
        heroFrame = 0;
        hero?.style.setProperty('--hero-copy-x', (heroTargetX * -4).toFixed(2) + 'px');
        hero?.style.setProperty('--hero-copy-y', (heroTargetY * -3).toFixed(2) + 'px');
        hero?.style.setProperty('--hero-visual-x', (heroTargetX * 11).toFixed(2) + 'px');
        hero?.style.setProperty('--hero-visual-y', (heroTargetY * 8).toFixed(2) + 'px');
        hero?.style.setProperty('--hero-rotate-x', (heroTargetY * -1.35).toFixed(2) + 'deg');
        hero?.style.setProperty('--hero-rotate-y', (heroTargetX * 1.8).toFixed(2) + 'deg');
    };

    hero?.addEventListener('pointermove', (event) => {
        const bounds = hero.getBoundingClientRect();
        heroTargetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
        heroTargetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
        if (!heroFrame) heroFrame = window.requestAnimationFrame(updateHeroParallax);
    }, { passive: true });

    hero?.addEventListener('pointerleave', () => {
        heroTargetX = 0;
        heroTargetY = 0;
        if (!heroFrame) heroFrame = window.requestAnimationFrame(updateHeroParallax);
    }, { passive: true });

    document.querySelectorAll('.button-primary, .project-choice, .technology-category').forEach((control) => {
        let frame = 0;
        let targetX = 0;
        let targetY = 0;

        const updateMagneticPosition = () => {
            frame = 0;
            control.style.setProperty('--magnetic-x', targetX.toFixed(2) + 'px');
            control.style.setProperty('--magnetic-y', targetY.toFixed(2) + 'px');
        };

        control.addEventListener('pointermove', (event) => {
            const bounds = control.getBoundingClientRect();
            targetX = ((event.clientX - bounds.left - bounds.width / 2) / bounds.width) * 5;
            targetY = ((event.clientY - bounds.top - bounds.height / 2) / bounds.height) * 5;
            if (!frame) frame = window.requestAnimationFrame(updateMagneticPosition);
        }, { passive: true });

        control.addEventListener('pointerleave', () => {
            targetX = 0;
            targetY = 0;
            if (!frame) frame = window.requestAnimationFrame(updateMagneticPosition);
        }, { passive: true });
    });
}

function restoreInitialAnchor() {
    const id = window.location.hash.slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        if (window.location.hash.slice(1) !== id) return;
        const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        window.scrollTo({
            top: target.getBoundingClientRect().top + window.scrollY - offset,
            behavior: 'instant'
        });
    }));
}

setupTheme();
populatePortfolio();
setupNavigation();
setupCursor();
setupMotionInteractions();
revealWithoutMotion();
restoreInitialAnchor();

initializeCinematicExperience().catch((error) => {
    document.body.dataset.sceneFallback = 'true';
    document.querySelectorAll('[data-reveal]').forEach((item) => item.classList.add('is-visible'));
    console.error('The cinematic portfolio experience could not initialize; content remains accessible.', error);
});
