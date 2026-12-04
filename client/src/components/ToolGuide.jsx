import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { toolGuides } from '../data/toolGuides';

export default function ToolGuide({ currentPath }) {
  const guide = toolGuides[currentPath];
  if (!guide) return null;
  return <section className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 sm:p-8" aria-label={guide.title}>
    <h2 className="text-2xl font-bold text-slate-950 dark:text-white">{guide.title}</h2>
    <p className="mt-4 leading-7">{guide.intro}</p>
    <ol className="mt-5 list-decimal space-y-3 pl-6 leading-7">{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>
    <h3 className="mt-7 text-lg font-bold text-slate-950 dark:text-white">Worked example</h3>
    <p className="mt-3 leading-7">{guide.example}</p>
    <h3 className="mt-7 text-lg font-bold text-slate-950 dark:text-white">Check your result and troubleshoot</h3>
    <ul className="mt-3 list-disc space-y-3 pl-6 leading-7">{guide.checks.map(check => <li key={check}>{check}</li>)}</ul>
    <div className="mt-6 flex flex-col gap-3 font-semibold text-blue-700 dark:text-blue-300">
      <Link className="underline underline-offset-4" to={guide.guide[0]}>{guide.guide[1]}</Link>
      <Link className="underline underline-offset-4" to={guide.next[0]}>{guide.next[1]}</Link>
    </div>
  </section>;
}
ToolGuide.propTypes = { currentPath: PropTypes.string.isRequired };
