(function () {
  const q = new URLSearchParams(location.search);
  const theme = q.get('theme') || 'light';
  const lang = q.get('lang') || 'en';
  const view = q.get('view') || 'list';

  chrome.storage.local.set({ settings: {
    theme, showAds: q.get('ads') !== '0', locale: lang, manualEntry: true,
  }});

  const personA = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Ada Lovelace',
    jobTitle: 'Chief Scientist',
    worksFor: { '@type': 'Organization', name: 'Analytical Engines Ltd' },
    email: 'ada@example.com',
    telephone: '+44 20 7946 0011',
    url: 'https://example.com/team/ada',
    address: { '@type': 'PostalAddress', addressLocality: 'London', addressCountry: 'UK' },
  };
  const personB = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Grace Hopper',
    jobTitle: 'Distinguished Engineer',
    worksFor: 'Navigation Systems',
    email: 'grace@example.org',
    url: 'https://example.org/people/grace',
  };
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Local First Lab',
    email: 'hello@localfirst.test',
    telephone: '+1 555 0100',
    url: 'https://localfirst.test/contact',
  };
  const vcard = `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Alan Turing\r\nORG:Computing Lab\r\nTITLE:Researcher\r\nEMAIL:alan@computing.test\r\nTEL:+44 20 7946 0022\r\nURL:https://computing.test/alan\r\nEND:VCARD`;

  const pages = [
    { host: 'example.com', title: 'Ada Lovelace — Team', url: 'https://example.com/team/ada', jsonLd: [JSON.stringify(personA)] },
    { host: 'example.org', title: 'Grace Hopper', url: 'https://example.org/people/grace', jsonLd: [JSON.stringify(personB)] },
    { host: 'localfirst.test', title: 'Contact Local First Lab', url: 'https://localfirst.test/contact', jsonLd: [JSON.stringify(org)] },
    {
      host: 'computing.test', title: 'Alan Turing', url: 'https://computing.test/alan', jsonLd: [],
      dom: [`<pre>${vcard}</pre>`],
    },
  ];
  let idx = 0;
  window.__MOCK_READ__ = () => {
    const p = pages[idx % pages.length];
    idx++;
    return {
      ok: true,
      jsonLd: p.jsonLd || [],
      microdataHtml: p.dom ? p.dom.join('\n') : '',
      domCandidates: p.dom || [],
      host: p.host,
      title: p.title,
      url: p.url,
      at: Date.now(),
    };
  };

  const waitFor = (fn, cb, tries = 100) => {
    let n = 0;
    const timer = setInterval(() => {
      const hit = fn();
      if (hit) { clearInterval(timer); cb(hit); }
      else if (++n > tries) { clearInterval(timer); document.body.dataset.ready = 'timeout'; }
    }, 100);
  };

  waitFor(() => document.querySelector('.tab[data-view]'), () => {
    document.documentElement.dataset.theme = theme;
    if (view === 'settings') {
      document.querySelector('.tab[data-view="settings"]').click();
      document.body.dataset.ready = '1';
      return;
    }
    if (view === 'export') {
      const clickAndAdd = () => {
        document.querySelector('#read-btn').click();
        waitFor(() => document.querySelector('[data-act="add"]'), () => document.querySelector('[data-act="add"]').click(), 30);
      };
      clickAndAdd();
      waitFor(() => document.querySelectorAll('.job-row').length >= 1, () => {
        clickAndAdd();
        waitFor(() => document.querySelectorAll('.job-row').length >= 2, () => {
          document.querySelector('[data-act="select-all"]').click();
          waitFor(() => document.querySelector('[data-act="export"]:not([disabled])'), () => {
            document.querySelector('[data-act="export"]').click();
            waitFor(() => document.querySelector('.compare-table'), () => { document.body.dataset.ready = '1'; }, 30);
          }, 30);
        }, 30);
      }, 30);
      return;
    }
    // 默认：抓取 4 页，加入通讯录
    const seedAll = () => {
      const readBtn = document.querySelector('#read-btn');
      if (!readBtn) return;
      readBtn.click();
      waitFor(() => document.querySelector('[data-act="add"]'), () => {
        document.querySelector('[data-act="add"]').click();
      }, 30);
    };
    seedAll();
    waitFor(() => document.querySelectorAll('.job-row').length >= 1, () => {
      seedAll();
      waitFor(() => document.querySelectorAll('.job-row').length >= 2, () => {
        seedAll();
        waitFor(() => document.querySelectorAll('.job-row').length >= 3, () => {
          seedAll();
          waitFor(() => document.querySelectorAll('.job-row').length >= 4, () => {
            document.body.dataset.ready = '1';
          }, 30);
        }, 30);
      }, 30);
    }, 30);
  });
})();
