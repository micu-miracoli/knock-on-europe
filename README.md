# Knock on Europe

**[Open the street](https://knock-on-europe.netlify.app)**

![A street of colourful European townhouses, each with a different front door](public/share.png)

Find investors in Europe by the way they let you in. Every investor is a house: the door is how to reach them, the floors are the largest cheque they publish, and the roof is their part of Europe.

- **Say what you are building** and the street rearranges itself around you, best fit first
- **Street, map or list**: on the map, the houses fly to their cities
- **Practise your pitch** on a door that opens further as your answers get stronger
- **Keep your doors**: track who you knocked on, follow up after a week, and earn keys for choosing well, never for volume

## The data

223 investors in 65 cities, each checked on its own website on 29 December 2026. What a firm does not publish stays blank. Only forms, contact pages and shared inboxes are listed. To correct one, edit `data/investors.psv` and run:

```bash
pnpm bake          # rebuilds lib/investors.json
pnpm check:doors   # opens every link and lists the ones that fail
```

The pitch score is a fixed checklist, not AI. Its weights come from Gompers, Gornall, Kaplan and Strebulaev, [How do venture capitalists make decisions?](https://doi.org/10.1016/j.jfineco.2019.06.011) (2020), Table 7.

## Run it

```bash
pnpm install
pnpm dev
pnpm test
```

Next.js static export, React and three.js. No backend, accounts or analytics: your pitch and progress stay in your browser.

Started and directed by [@micu-miracoli](https://github.com/micu-miracoli). Research, design and code made with [Claude](https://claude.com).

## Licence

[MIT](LICENSE)
