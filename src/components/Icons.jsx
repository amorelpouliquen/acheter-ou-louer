const paths = {
  arrow: <><path d="M4 12h15"/><path d="m13 5 7 7-7 7"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  graph: <><path d="M4 4v16h16"/><path d="m7 15 4-4 4 2 5-6"/></>,
  home: <><path d="m3 11 9-7 9 7"/><path d="M6 10v10h12V10M10 20v-5h4v5"/></>,
  key: <><circle cx="7.5" cy="15.5" r="4.5"/><path d="m11 12 7-7 3 3-2 2-2-2"/></>,
  link: <><path d="M10 13a4 4 0 0 0 6 .5l4-4a4 4 0 0 0-5.7-5.7l-2 2"/><path d="M14 11a4 4 0 0 0-6-.5l-4 4a4 4 0 0 0 5.7 5.7l2-2"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></>,
  reset: <><path d="M4 11a8 8 0 1 1 2 6"/><path d="M4 5v6h6"/></>,
  save: <><path d="M6 4h12v16l-6-4-6 4z"/></>,
}

export default function Icon({ name, size = 20 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}
