const paths = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),

  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m5 9v-2a6 6 0 0 0-4-5" />
    </>
  ),

  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),

  messages: (
    <>
      <path d="M4 4h16v12H9l-5 4z" />
      <path d="M8 9h8m-8 3h5" />
    </>
  ),

  heart: (
    <path d="M12 21 4 13C-1 8 6 2 12 8c6-6 13 0 8 5z" />
  ),

  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
    </>
  ),

  list: (
    <path d="m3 6 1 1 3-3m-4 8 1 1 3-3m-4 8 1 1 3-3M11 6h10m-10 6h10m-10 6h10" />
  ),

  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="m9 3 1 3h4l1-3 3 2-1 3 2 2 3 1v3l-3 1-2 2 1 3-3 2-1-3h-4l-1 3-3-2 1-3-2-2-3-1v-3l3-1 2-2-1-3z" />
    </>
  ),

  book: (
    <path d="M12 5v15M3 4h5a4 4 0 0 1 4 2 4 4 0 0 1 4-2h5v15h-5a4 4 0 0 0-4 2 4 4 0 0 0-4-2H3z" />
  ),

  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 1 1 4 3c-1 1-1 1-1 2m0 3h.01" />
    </>
  ),

  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </>
  ),

  bell: (
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 9h18c0-1-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
  ),

  down: <path d="m6 9 6 6 6-6" />,

  right: <path d="m9 6 6 6-6 6" />,

  logout: (
    <path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h13" />
  ),

  home: (
    <path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7" />
  ),

  close: <path d="m6 6 12 12M18 6 6 18" />
};

export default function MemberIcon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}