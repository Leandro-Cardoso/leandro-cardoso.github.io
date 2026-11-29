import { mountTemplate, loadJSON } from '../../js/loader.js';
import { render as renderPrintButton } from '../../components/print-button/print-button.js';

export async function render(target) {
  if (!target) return;

  await mountTemplate(target, './views/resume/resume.html', './views/resume/resume.css');

  const [
    bioData,
    contactsData,
    expertiseData,
    techData,
    experiencesData,
    educationData,
    certificationsData,
    languagesData
  ] = await Promise.all([
    loadJSON('./data/bio-profile.json'),
    loadJSON('./data/contacts.json'),
    loadJSON('./data/expertise.json'),
    loadJSON('./data/technologies.json'),
    loadJSON('./data/experiences.json'),
    loadJSON('./data/education.json'),
    loadJSON('./data/certifications.json'),
    loadJSON('./data/languages.json'),
    renderPrintButton(target.querySelector('#resume-print-btn-slot'), {
      label: 'Imprimir / Salvar PDF'
    })
  ]);

  // Mapa rápido slug -> título oficial (ex: "postgresql" -> "PostgreSQL")
  const techMap = new Map();
  (techData.items || []).forEach(t => {
    techMap.set(t.icon.toLowerCase(), t.title);
  });

  const formatTechList = (slugs = []) =>
    slugs.map(slug => techMap.get(slug.toLowerCase()) || slug).join(', ');

  // 1. Cabeçalho & Contatos (com URLs explícitas para leitura de ATS/IA)
  target.querySelector('#cv-name').textContent = bioData.name;
  target.querySelector('#cv-role').textContent = bioData.title;

  const contactsEl = target.querySelector('#cv-contacts');
  const contactItems = [];

  if (contactsData.location) contactItems.push(`<span>${contactsData.location}</span>`);
  if (contactsData.phone) contactItems.push(`<span>${contactsData.phone}</span>`);
  if (contactsData.email) contactItems.push(`<a href="mailto:${contactsData.email}">${contactsData.email}</a>`);

  (contactsData.socials || []).forEach(s => {
    if (s.name.toLowerCase() !== 'whatsapp') {
      const cleanUrl = s.url.replace(/^https?:\/\//, '');
      contactItems.push(`<a href="${s.url}" target="_blank" rel="noopener">${s.name}: ${cleanUrl}</a>`);
    }
  });

  contactsEl.innerHTML = contactItems.join(' • ');

  // 2. Resumo Profissional (direto e rico em contexto)
  const summaryText = [bioData.subtitle, ...(bioData.bio?.paragraphs || [])].join(' ');
  target.querySelector('#cv-summary').textContent = summaryText;

  // 3. Competências Técnicas & Palavras-Chave (por área + stack completa)
  const skillsEl = target.querySelector('#cv-skills');
  skillsEl.innerHTML = '';

  (expertiseData.items || []).forEach(area => {
    const row = document.createElement('div');
    row.className = 'cv-skill-row';
    row.innerHTML = `<strong>${area.title}:</strong> ${formatTechList(area.technologies)} — ${area.description}`;
    skillsEl.appendChild(row);
  });

  // Consolida todas as tecnologias e tags únicas como palavras-chave para ATS
  const allKeywords = new Set();
  (techData.items || []).forEach(t => allKeywords.add(t.title));
  (experiencesData.items || []).forEach(exp => (exp.customTags || []).forEach(tag => allKeywords.add(tag)));
  (certificationsData.items || []).forEach(cert => (cert.customTags || []).forEach(tag => allKeywords.add(tag)));

  const keywordsRow = document.createElement('div');
  keywordsRow.className = 'cv-skill-row';
  keywordsRow.innerHTML = `<strong>Palavras-Chave &amp; Ferramentas:</strong> ${Array.from(allKeywords).join(' • ')}`;
  skillsEl.appendChild(keywordsRow);

  // 4. Experiência Profissional
  const expContainer = target.querySelector('#cv-experiences');
  expContainer.innerHTML = '';

  (experiencesData.items || []).forEach(exp => {
    const article = document.createElement('article');
    article.className = 'cv-entry';

    const keywords = [
      ...((exp.technologies || []).map(s => techMap.get(s.toLowerCase()) || s)),
      ...(exp.customTags || [])
    ];

    article.innerHTML = `
      <div class="cv-entry-header">
        <div>
          <span class="cv-entry-title">${exp.role}</span>
          <span class="cv-entry-company"> — ${exp.company} (${exp.type})</span>
        </div>
        <span class="cv-entry-period">${exp.period}</span>
      </div>
      <p class="cv-entry-desc">${exp.description}</p>
      ${keywords.length ? `<div class="cv-entry-keywords">Stack &amp; Competências: ${keywords.join(', ')}</div>` : ''}
    `;

    expContainer.appendChild(article);
  });

  // 5. Formação Acadêmica
  const eduContainer = target.querySelector('#cv-education');
  eduContainer.innerHTML = '';

  (educationData.items || []).forEach(edu => {
    const article = document.createElement('article');
    article.className = 'cv-entry';

    article.innerHTML = `
      <div class="cv-entry-header">
        <div>
          <span class="cv-entry-title">${edu.degree} em ${edu.course}</span>
          <span class="cv-entry-company"> — ${edu.institution} (${edu.status})</span>
        </div>
        <span class="cv-entry-period">${edu.period}</span>
      </div>
    `;

    eduContainer.appendChild(article);
  });

  // 6. Certificações & Idiomas
  const certList = target.querySelector('#cv-certifications');
  certList.innerHTML = '';

  (certificationsData.items || []).forEach(cert => {
    const li = document.createElement('li');
    const hoursText = cert.hours ? ` (${cert.hours})` : '';
    li.innerHTML = `<strong>${cert.title}</strong> — ${cert.issuer}, ${cert.year}${hoursText}`;
    certList.appendChild(li);
  });

  const langBox = target.querySelector('#cv-languages');
  const langSummary = (languagesData.items || [])
    .map(l => `${l.name} (${l.level})`)
    .join(' • ');
  langBox.innerHTML = `<strong>Idiomas:</strong> ${langSummary}`;
}
