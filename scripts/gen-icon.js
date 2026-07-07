// Script ponctuel : rasterise resources/icon.svg en resources/icon.png (1024x1024)
// en utilisant le moteur Chromium déjà embarqué par Electron (pas de dépendance
// supplémentaire type sharp/canvas nécessaire).
const { app, BrowserWindow } = require('electron')
const path = require('path')
const fs = require('fs')

app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({
      width: 1024,
      height: 1024,
      show: false,
      transparent: true,
      backgroundColor: '#00000000',
      webPreferences: { offscreen: true }
    })

    const svgPath = path.join(__dirname, '..', 'resources', 'icon.svg')

    await win.loadFile(svgPath)
    await new Promise((resolve) => setTimeout(resolve, 800))

    const image = await win.webContents.capturePage()
    const outPath = path.join(__dirname, '..', 'resources', 'icon.png')
    fs.writeFileSync(outPath, image.toPNG())
    console.log('Icône générée:', outPath, image.getSize())
  } catch (err) {
    console.error('ERREUR:', err)
  } finally {
    app.quit()
  }
})

process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED:', err)
  app.quit()
})
