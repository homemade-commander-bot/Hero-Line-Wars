"""The test machine has no graphics card, so the game would rightly switch to its light picture. card(page) tells it there is one; SOFT=1 in the environment leaves it alone."""
import os, pathlib
def card(page):
    page.add_init_script('document.hasFocus=()=>true') if os.environ.get('SOFT') else page.add_init_script(path=str(pathlib.Path(__file__).with_name('asgpu.js')))
    return page
