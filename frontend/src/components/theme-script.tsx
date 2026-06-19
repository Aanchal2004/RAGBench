export function ThemeScript() {
  const script = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(d){r.classList.add('dark')}else{r.classList.remove('dark')}}catch(e){}})()`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
