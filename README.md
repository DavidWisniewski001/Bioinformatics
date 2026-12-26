# Bioinformatics algorithms

[![Bioinformatics algorithms: a pin table showing the best alignment of two DNA sequences](promo/pictures/cover.png)](promo/bioinformatics-promo.mp4)

An interactive course on how bioinformatics methods work. Change a sequence, a score or a line of code, and the answer changes with it.

It has 37 lessons and 74 check questions, in English, Spanish, Portuguese and Tagalog. The lessons run from sequence alignment, RNA folding, gene trees and DNA chips through Python for biology to read mapping, SNP calling, repeats and RNA-Seq.

**[Open the lesson](https://davidwisniewski001.github.io/Bioinformatics/)** in your browser. The files are at [github.com/DavidWisniewski001/Bioinformatics](https://github.com/DavidWisniewski001/Bioinformatics).

**[Watch the promo video](promo/bioinformatics-promo.mp4)** (52 seconds, with music)

| | |
|---|---|
| ![Alignment table](promo/pictures/alignment-table.png) | ![DNA on a gel](promo/pictures/dna-gel.png) |
| ![Rack of sequencing reads](promo/pictures/read-rack.png) | ![Genotypes from low-depth sequencing](promo/pictures/skim-genotypes.png) |
| ![A lesson in Spanish](promo/pictures/languages.png) | ![Lessons on a phone](promo/pictures/phones.png) |

## Run it on your own computer

The lesson is a plain web page in the [`docs`](docs) folder, with nothing to install or build. Browsers won't run it by double-clicking the file, so start a small web server:

```
git clone https://github.com/DavidWisniewski001/Bioinformatics.git
cd Bioinformatics/docs
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Pick a language from the menu at the top right.

## Sources and notices

The lessons draw on three textbooks: *Bioinformatics Algorithms: Techniques and Applications* (Măndoiu and Zelikovsky, editors), *Python for Bioinformatics* (Bassi) and *Plant Bioinformatics: Methods and Protocols* (Edwards, editor). The text, questions and figures were made for this course. A few short example inputs come from the books, and each lesson names the pages behind it. The books themselves are not in this repository.

- **Independent.** This project is not affiliated with or endorsed by the authors, editors or publishers of these books, and it doesn't replace them.
- **For learning only.** Don't use it for medical or laboratory decisions. It comes as is, with no promise that it is free of mistakes.
- **Privacy.** The lesson has no cookies, trackers or accounts, and loads nothing from other companies. Quiz answers and the chosen language stay in the visitor's browser. The site is hosted by GitHub, which logs visitors' IP addresses ([GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)).
- **Rights concerns.** If you hold rights in something here, please [open an issue](https://github.com/DavidWisniewski001/Bioinformatics/issues).

The 3D-style machines are drawn with a kit under the MIT licence ([licence text](docs/iso-kit-license.txt)). The fonts, Familjen Grotesk, JetBrains Mono and Source Sans 3, are under the SIL Open Font License ([licence texts](docs/fonts)).

## Get the books

These lessons are unofficial study aids. They aren't affiliated with or endorsed by the authors or publishers, and they don't replace the books. Please buy from the original publisher:

- I. Măndoiu and A. Zelikovsky (eds.), *Bioinformatics Algorithms: Techniques and Applications* (Wiley, 2008): [Wiley](https://www.wiley.com/en-us/Bioinformatics+Algorithms:+Techniques+and+Applications-p-9780470097731)
- S. Bassi, *Python for Bioinformatics* (2nd edition, CRC Press, 2017): [Routledge / CRC Press](https://www.routledge.com/Python-for-Bioinformatics/Bassi/p/book/9781138035263)
- D. Edwards (ed.), *Plant Bioinformatics: Methods and Protocols* (2nd edition, Humana Press, 2016): [Springer](https://link.springer.com/book/10.1007/978-1-4939-3167-5)
