<template>
  <div class="setup">
    <strong>Kailangan ng TMDB token para sa Movies at TV.</strong>
    <ol>
      <li>Gumawa ng libreng account sa <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener">themoviedb.org</a>.</li>
      <li>Pumunta sa <em>Settings → API</em> at kopyahin ang <strong>API Read Access Token</strong>.</li>
      <li>Sa project folder, gumawa ng <code>.env</code> file: <code>VITE_TMDB_TOKEN=iyong_token</code></li>
      <li>I-restart ang <code>npm run dev</code> (o i-build ulit).</li>
    </ol>
    <p class="muted">Gumagana na ang Anime kahit wala pa nito.</p>
  </div>
</template>

<style scoped>
.setup {
  padding: 20px 24px;
  border-radius: var(--radius);
  background: var(--surface);
  border: 1px solid var(--accent);
}
ol { margin: 10px 0; padding-left: 20px; }
a { color: var(--accent); text-decoration: underline; }
code { background: var(--surface-2); padding: 1px 6px; border-radius: 4px; }
p { margin: 0; }
</style>
