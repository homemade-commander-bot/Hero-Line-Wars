"""python3 sheet.py -> labelled overview of the finished atlas in shots/atlas.jpg"""
import cv2, json, numpy as np
if __name__ == '__main__':
    d = 'assets/icons/'; a = cv2.imread(d + 'icons.webp'); m = json.load(open(d + 'icons.json')); s, n = m['s'], m['n']; ids = sorted(m['map'], key=lambda k: m['map'][k]); W = 88; cols = 22; rows = -(-len(ids) // cols); o = np.zeros((rows * (W + 13), cols * W, 3), np.uint8)
    for k, i in enumerate(ids): q = m['map'][i]; t = cv2.resize(a[q // n * s:q // n * s + s, q % n * s:q % n * s + s], (W - 4, W - 4), interpolation=cv2.INTER_AREA); y, x = k // cols * (W + 13), k % cols * W; o[y + 2:y + W - 2, x + 2:x + W - 2] = t; cv2.putText(o, i[:14], (x + 3, y + W + 8), 0, .3, (210, 210, 210), 1, cv2.LINE_AA)
    cv2.imwrite('shots/atlas.jpg', o, [1, 88])
