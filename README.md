# Bioinformatics algorithms

[![Bioinformatics algorithms: a pin table showing the best alignment of two DNA sequences](promo/pictures/cover.png)](promo/bioinformatics-promo.mp4)

An interactive course on how bioinformatics methods work. Change a sequence, a score or a line of code, and the answer changes with it.

It has 37 lessons and 74 check questions, in English, Spanish, Portuguese and Tagalog. The lessons run from sequence alignment, RNA folding, gene trees and DNA chips through Python for biology to read mapping, SNP calling, repeats and RNA-Seq.

**Find it at [github.com/DavidWisniewski001/Bioinformatics-](https://github.com/DavidWisniewski001/Bioinformatics-)**

**[Watch the promo video](promo/bioinformatics-promo.mp4)** (52 seconds, with music)

| | |
|---|---|
| ![Alignment table](promo/pictures/alignment-table.png) | ![DNA on a gel](promo/pictures/dna-gel.png) |
| ![Rack of sequencing reads](promo/pictures/read-rack.png) | ![Genotypes from low-depth sequencing](promo/pictures/skim-genotypes.png) |
| ![A lesson in Spanish](promo/pictures/languages.png) | ![Lessons on a phone](promo/pictures/phones.png) |

## Open the lesson

The lesson is a plain web page in the [`docs`](docs) folder, with nothing to install or build. Browsers won't run it by double-clicking the file, so start a small web server:

```
git clone https://github.com/DavidWisniewski001/Bioinformatics-.git
cd Bioinformatics-/docs
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Pick a language from the menu at the top right.

The lessons draw on three textbooks: *Bioinformatics Algorithms: Techniques and Applications* (Măndoiu and Zelikovsky, editors), *Python for Bioinformatics* (Bassi) and *Plant Bioinformatics: Methods and Protocols* (Edwards, editor). The text, questions and figures were made for this course, and the book pages behind each lesson are named in it. The 3D-style machines are drawn with a kit under the MIT licence ([licence text](docs/iso-kit-license.txt)).
