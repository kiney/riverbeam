import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'riverbeam-local-launch',
      apply: 'build',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // A redirect alone races the browser's preload scanner. Keep Vite's
          // generated module, preload and CSS tags inert on file://. Both local
          // entry points then use the same path for browser saves.
          // A dynamically inserted stylesheet needs explicit render blocking
          // to keep a slow connection from showing an unstyled menu.
          return html
            .replaceAll('rel="stylesheet"', 'rel="stylesheet" blocking="render"')
            .replace('</title>', '</title>\n    <template id="web-assets">')
            .replace(
              '</head>',
              `  </template>
    <script>
      if (location.protocol === 'file:') {
        location.replace('./Riverbeam.html' + location.search + location.hash)
      } else {
        const assets = document.getElementById('web-assets')
        assets.replaceWith(document.importNode(assets.content, true))
      }
    </script>
  </head>`,
            )
        },
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.includes('/three/')) return 'three-webgl'
        },
      },
    },
  },
})
