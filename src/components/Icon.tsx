const PATHS = {
  home: "M4 11.5 12 4l8 7.5V19a1.5 1.5 0 0 1-1.5 1.5H15V15H9v5.5H5.5A1.5 1.5 0 0 1 4 19Z",
  certs: "M12 3.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM8.6 14.6 7 21l5-2.6L17 21l-1.6-6.4M9.6 9.6l1.7 1.7 3.2-3.4",
  progress: "M4 20.5h16M6.5 17v-4M12 17V8.5M17.5 17V4.5",
  settings: "M4 7h8M18 7h2M4 17h2M12 17h8M15 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM9 14.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
  back: "M14.5 5 7.5 12l7 7",
  close: "M6 6l12 12M18 6 6 18",
  sheet: "M7.5 7.5h.01M7.5 12h.01M7.5 16.5h.01M12 7.5h5M12 12h5M12 16.5h5M5.5 3.5h13A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19V5a1.5 1.5 0 0 1 1.5-1.5Z",
  flag: "M6 21V4.5M6 5c4-2.5 7 2 12 0v8.5c-5 2-8-2.5-12 0",
  star: "m12 4 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.6-5 2.6.9-5.6-4-4 5.6-.8Z",
  flame: "M13.2 2.5c.6 3.4 5.3 5.4 5.3 11.2a6.5 6.5 0 0 1-13 .1c0-2.4 1-4.1 2.2-5.5.2 1.4.8 2.3 1.7 2.7-.3-3.5.9-6.8 3.8-8.5ZM12 20.2a2.7 2.7 0 0 0 2.7-2.8c0-1.7-1.5-2.5-2.3-4.1-1.2 1.2-3.1 2.2-3.1 4.2A2.7 2.7 0 0 0 12 20.2Z",
  next: "m9.5 5 7 7-7 7",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, fill }: { name: IconName; fill?: boolean }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} fillRule="evenodd" /></svg>
);
