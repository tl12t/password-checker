# Will your password hold? / هل تصمد كلمة مرورك؟

A Data Privacy course project. Type a password and the site tells you:

1. **Dictionary:** whether it appears in a list of the 100,000 most-used passwords published on GitHub, and on which line.
2. **Breaches:** how many times it appeared in real data breaches (Have I Been Pwned).
3. **Strength:** an estimate of how long it would take to crack.

A 3D padlock (three.js) plays out the dictionary attack: it spins while the dictionary words flick past, then shatters if the password is found or weak, strains if it is fair, or slams shut if it holds.

## Privacy by design

A page that asks for passwords looks like phishing, so this one is built to prove it isn't:

| Check | Where it runs | What leaves the device |
|---|---|---|
| Dictionary | In the browser. The list is downloaded and searched locally (`js/app.js`). | Nothing |
| Strength | In the browser, with zxcvbn. | Nothing |
| Breaches | SHA-1 hash computed in the browser. Only the **first 5 hex characters** are sent to `api.pwnedpasswords.com` (k-anonymity), with padding enabled. The match is done locally. | 5 characters of a hash |

The site has no backend, no storage, no analytics and no cookies. The page shows the hash live, with the part that was sent highlighted.

## Files

```
index.html        page structure
css/style.css     design
js/i18n.js        Arabic and English text
js/app.js         checks and results
js/scene.js       3D padlock scene
data/top100k.txt  the wordlist
vendor/           three.js, GSAP, zxcvbn
```

## Run locally

Serve the folder over HTTP (the breach check needs `https` or `localhost`):

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Credits

- Wordlist: `100k-most-used-passwords-NCSC.txt` from [SecLists](https://github.com/danielmiessler/SecLists) (MIT)
- Breach data: [Have I Been Pwned – Pwned Passwords](https://haveibeenpwned.com/Passwords)
- Strength estimation: [zxcvbn](https://github.com/dropbox/zxcvbn) (MIT)
- 3D: [three.js](https://threejs.org) (MIT)
- Animation: [GSAP](https://gsap.com) (free under the GSAP standard license)
- Fonts: Alexandria and JetBrains Mono (Google Fonts, OFL)
