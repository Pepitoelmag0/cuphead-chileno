import pathlib
aqui = pathlib.Path(__file__).parent
s = aqui / "src"
h = (s/"index.html").read_text()
h = h.replace('<link rel="stylesheet" href="estilo.css">', "<style>\n"+(s/"estilo.css").read_text()+"</style>")
import base64
(s/"cancion.js").write_text('const CANCION = "' + base64.b64encode((s/"cancion.mp3").read_bytes()).decode() + '";\n')
for f in ["cancion.js", "juego.js", "jefes.js", "mundo.js"]:
    h = h.replace(f'<script src="{f}"></script>', "<script>\n"+(s/f).read_text()+"</script>")
(aqui/"index.html").write_text(h)
