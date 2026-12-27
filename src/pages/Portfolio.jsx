import { Link, useLocation } from 'react-router-dom';
const titles = { projects: 'Things I’ve built', experience: 'Learning by doing', achievements: 'Milestones along the way', hobbies: 'Beyond the keyboard' };
function SafeLink({ href, children }) {
  if (!href || !/^https:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}
function Cards({ items }) {
  return items.length ? <div className="cards">{items.map(item => <article className="card" key={item.id}>
    {item.imageUrl && <img src={item.imageUrl} alt="" loading="lazy" />}
    <div className="card-body"><p className="eyebrow">{item.subtitle}</p><h2>{item.title}</h2>
      {item.startDate && <p className="dates"><time dateTime={item.startDate}>{item.startDate}</time>{item.endDate && <> — <time dateTime={item.endDate}>{item.endDate}</time></>}</p>}
      <p className="preserve-lines">{item.description}</p><SafeLink href={item.link}>Explore ↗</SafeLink></div>
  </article>)}</div> : <p className="empty-state">More to share soon. Stay curious.</p>;
}
export default function Portfolio({ content }) {
  const { pathname } = useLocation();
  if (!content) return null;
  const p = content.profile;
  const section = pathname.slice(1);
  if (titles[section]) return <section className="page"><p className="eyebrow">{section}</p><h1>{titles[section]}</h1><Cards items={content[section]} /></section>;
  if (section === 'profile') return <section className="page about"><p className="eyebrow">A little about me</p><h1>{p.name}</h1><p className="lead preserve-lines">{p.description}</p>
    <div className="about-grid"><article><h2>Background</h2><p>{p.location}</p>{p.birthDate && <p>Born <time dateTime={p.birthDate}>{p.birthDate}</time></p>}<p className="preserve-lines">{p.education}</p></article>
      <article><h2>Toolkit & interests</h2><div className="tags">{p.skills.map(skill => <span key={skill}>{skill}</span>)}</div></article></div><Contact profile={p} /></section>;
  return <>
    <section className="hero page"><div><p className="eyebrow">A personal corner of the internet</p><h1>Hi, I’m<br /><span>{p.name.split(' ')[0]}.</span></h1><p className="headline">{p.headline}</p><p className="lead preserve-lines">{p.description}</p>
      <div className="actions"><Link className="button" to="/projects">Explore my work ↗</Link><Link className="button secondary" to="/profile">Get to know me</Link></div></div>
      <div className="portrait">{p.imageUrl && <img src={p.imageUrl} alt={p.name} fetchPriority="high" />}<span>{p.location || 'Building & learning'}</span></div>
    </section>
    <section className="page featured"><div className="section-heading"><div><p className="eyebrow">Selected work</p><h2>From idea to reality.</h2></div><Link to="/projects">All projects ↗</Link></div><Cards items={content.projects.slice(0, 3)} /></section>
    <section className="page"><Contact profile={p} /></section>
  </>;
}
function Contact({ profile: p }) {
  return <div className="contact-panel"><div><p className="eyebrow">Let’s connect</p><h2>Have something in mind?</h2></div><div className="contact-links">
    {p.email && <a href={`mailto:${p.email}`}>Email me ↗</a>}<SafeLink href={p.githubUrl}>GitHub ↗</SafeLink><SafeLink href={p.linkedinUrl}>LinkedIn ↗</SafeLink><SafeLink href={p.resumeUrl}>Résumé ↗</SafeLink>
  </div></div>;
}
