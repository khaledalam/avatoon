import { useState } from 'react';
import { Avatoon, LipSyncAvatoon, type AvatoonGoal } from 'avatoon';
import './App.css';
import visemeJson from './visemeData.json';

// Resolve public assets against the Vite base URL so they work on GitHub Pages
// (served from the /avatoon/ subpath) as well as locally.
const avatarUrl = `${import.meta.env.BASE_URL}avatar.glb`;

const GITHUB_URL = 'https://github.com/khaledalam/avatoon';
const NPM_URL = 'https://www.npmjs.com/package/avatoon';
const SPONSOR_URL = 'https://github.com/sponsors/khaledalam';

const GOALS: AvatoonGoal[] = ['Normal', 'Muscle', 'Sleep'];

export type Lang = 'en' | 'ar';

const T = {
  en: {
    tagline: ['Animated 3D avatars with real-time, viseme-driven lip-sync for', '.'],
    copy: 'Copy to clipboard',
    copied: '✓ copied',
    star: '⭐ Star on GitHub',
    npm: '📦 View on npm',
    sponsor: '💖 Sponsor',
    syncedTitle: 'Audio-synced lip-sync',
    syncedText: ['The', 'component plays audio and drives mouth shapes from a', 'timeline. Try a gesture preset:'],
    presetLabel: 'Gesture preset',
    goals: { Normal: 'Normal', Muscle: 'Muscle', Sleep: 'Sleep' } as Record<AvatoonGoal, string>,
    proceduralTitle: 'Procedural lip-sync',
    proceduralText: ['The lightweight', 'animates a natural talking mouth with no audio or viseme data — just hit play.'],
    builtBy: 'Built by',
    author: 'Khaled Alam',
    authorUrl: 'https://khaledalam.net/',
    sponsorLink: 'Sponsor 💖',
    license: 'MIT License',
    switchLabel: 'العربية',
    switchHref: 'ar/',
    switchLang: 'ar',
  },
  ar: {
    tagline: ['شخصيات ثلاثية الأبعاد متحركة تحرّك شفاهها مع الكلام لحظةً بلحظة اعتماداً على الفونيمات المرئية (visemes)، لمكتبة', '.'],
    copy: 'انسخ الأمر',
    copied: '✓ تم النسخ',
    star: '⭐ ضع نجمة على GitHub',
    npm: '📦 الحزمة على npm',
    sponsor: '💖 ادعم المشروع',
    syncedTitle: 'مزامنة الشفاه مع الصوت',
    syncedText: ['يشغّل المكوّن', 'الصوت ويحرّك أشكال الفم وفق جدول زمني', '. جرّب وضعية من الوضعيات:'],
    presetLabel: 'وضعية الحركة',
    goals: { Normal: 'عادي', Muscle: 'قوي', Sleep: 'نائم' } as Record<AvatoonGoal, string>,
    proceduralTitle: 'تحريك الشفاه تلقائياً',
    proceduralText: ['يحرّك المكوّن الخفيف', 'الفم حركة كلام طبيعية دون صوت ولا بيانات فونيمات، فقط اضغط تشغيل.'],
    builtBy: 'من تطوير',
    author: 'خالد علام',
    authorUrl: 'https://khaledalam.net/ar/',
    sponsorLink: 'ادعم المشروع 💖',
    license: 'رخصة MIT',
    switchLabel: 'English',
    switchHref: '../',
    switchLang: 'en',
  },
};

function App({ lang = 'en' }: { lang?: Lang }) {
  const t = T[lang];
  const [goal, setGoal] = useState<AvatoonGoal>('Normal');
  const [copied, setCopied] = useState(false);

  const copyInstall = () => {
    navigator.clipboard?.writeText('npm install avatoon').then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="page">
      <a className="lang-switch" href={t.switchHref} hrefLang={t.switchLang} lang={t.switchLang}>
        {t.switchLabel}
      </a>
      <header className="hero">
        <h1 className="hero__title">
          <span aria-hidden>🧠</span> Avatoon
        </h1>
        <p className="hero__tagline">
          {t.tagline[0]} <strong dir="ltr">React Three Fiber</strong>
          {t.tagline[1]}
        </p>

        <button className="install" onClick={copyInstall} title={t.copy} dir="ltr">
          <code>npm install avatoon</code>
          <span className="install__hint">{copied ? t.copied : '📋'}</span>
        </button>

        <div className="hero__cta">
          <a className="btn btn--primary" href={GITHUB_URL} target="_blank" rel="noreferrer">
            {t.star}
          </a>
          <a className="btn" href={NPM_URL} target="_blank" rel="noreferrer">
            {t.npm}
          </a>
          <a className="btn btn--sponsor" href={SPONSOR_URL} target="_blank" rel="noreferrer">
            {t.sponsor}
          </a>
        </div>
      </header>

      <main className="demos">
        <section className="card">
          <div className="card__head">
            <h2>{t.syncedTitle}</h2>
            <p>
              {t.syncedText[0]} <code dir="ltr">&lt;Avatoon&gt;</code> {t.syncedText[1]}{' '}
              <code dir="ltr">visemeJson</code>
              {lang === 'en' ? ' ' : ''}
              {t.syncedText[2]}
            </p>
            <div className="goals" role="group" aria-label={t.presetLabel}>
              {GOALS.map(g => (
                <button
                  key={g}
                  className={`chip${goal === g ? ' chip--active' : ''}`}
                  onClick={() => setGoal(g)}
                >
                  {t.goals[g]}
                </button>
              ))}
            </div>
          </div>
          <div className="stage">
            <Avatoon
              key={goal}
              glbUrl={avatarUrl}
              goal={goal}
              visemeJson={visemeJson}
              showPlayVoiceButton
              onRenderComplete={() => console.log('Render complete')}
            />
          </div>
        </section>

        <section className="card">
          <div className="card__head">
            <h2>{t.proceduralTitle}</h2>
            <p>
              {t.proceduralText[0]} <code dir="ltr">&lt;LipSyncAvatoon&gt;</code>{' '}
              {t.proceduralText[1]}
            </p>
          </div>
          <div className="stage stage--muted">
            <LipSyncAvatoon glbUrl={avatarUrl} />
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>
          {t.builtBy}{' '}
          <a href={t.authorUrl} target="_blank" rel="noreferrer">
            {t.author}
          </a>
        </span>
        <span className="dot">·</span>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <span className="dot">·</span>
        <a href={NPM_URL} target="_blank" rel="noreferrer">
          npm
        </a>
        <span className="dot">·</span>
        <a href={SPONSOR_URL} target="_blank" rel="noreferrer">
          {t.sponsorLink}
        </a>
        <span className="dot">·</span>
        <span>{t.license}</span>
      </footer>
    </div>
  );
}

export default App;
