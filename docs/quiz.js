// Two questions per lesson: [question, options, index of the right one, why].
export const QUIZ = {
  align: [
    ["You raise the gap penalty from 1 to 5. What happens to the best global alignment?", ["It uses more gaps", "It uses fewer gaps and accepts mismatches instead", "It stays the same, only the score changes"], 1, "Each straight step now costs more, so diagonal steps win even when the letters differ. Try it on the table."],
    ["Both sequences double in length. How does the work of filling the table change?", ["It doubles", "It grows four times", "It grows eight times"], 1, "The table has one cell for each pair of positions, so the work is proportional to the product of the lengths."],
  ],
  fold: [
    ["Why can’t this recursion handle crossing arcs?", ["Crossing pairs never happen in nature", "An arc splits the strand into an inside and an outside that are solved separately", "Crossing arcs would give too few pairs"], 1, "The method relies on inside and outside being independent. A crossing arc ties them together. Pseudoknots do occur in real RNA."],
    ["A strand is 10 times longer. About how much more work is the O(n³) method?", ["30 times", "100 times", "1,000 times"], 2, "10³ = 1,000."],
  ],
  hmm: [
    ["A single C sits in a long run of A and T. With a high chance of staying, what does the model say?", ["It is a one-letter island", "It is background", "It can’t decide"], 1, "Making it an island needs two unlikely changes of state, in and out. One C is not enough evidence to pay for both."],
    ["Which question does Viterbi answer?", ["Which state is most likely at this one position?", "Which complete path of states is most likely?", "How likely is the sequence under the model?"], 1, "Viterbi maximises over whole paths. The first question is posterior decoding, and the third is answered by the forward algorithm."],
  ],
  shift: [
    ["Why is one of the two rows of 0s and 1s reversed first?", ["A convolution adds up pairs whose positions have a constant sum, and we need a constant difference", "To make the transform faster", "Because DNA has two strands"], 0, "Reversing B turns position j into −j. A constant sum then means a constant difference, which is a shift."],
    ["Protein has 20 letters instead of 4. How does the FFT method’s cost change, at the same length?", ["It does not change", "About 5 times more", "About 25 times more"], 1, "There is one convolution per letter, so the cost grows with the alphabet: 20/4 = 5."],
  ],
  seeds: [
    ["Two seeds each have 11 required positions. One is solid, one is spaced. What is equal for both?", ["The chance of a hit at one given position", "The chance of finding the alignment", "The number of places the seed fits"], 0, "Eleven columns must match either way, so it is p¹¹. The spaced seed is longer, so it even fits in slightly fewer places."],
    ["You shorten a solid seed from 11 to 10. What is the price?", ["About 4 times as many chance hits to check", "Fewer true alignments are found", "Nothing, it is better in every way"], 0, "A random letter matches with probability 1/4, so each position you drop lets through about four times more false hits."],
  ],
  clusters: [
    ["In the second genome, the run 7 8 6 5 appears. Is {5, 6, 7, 8} a common interval?", ["No, the order is different", "Yes, the set is contiguous in both", "Only if all strands agree"], 1, "Largest minus smallest is 3, one less than the length 4. Order and strand don’t matter for common intervals."],
    ["Two genomes are identical, with 10 genes each. How many common intervals are there, counting single genes?", ["10", "45", "55"], 2, "Every run counts: 10 × 11 / 2 = 55. That is why the strong intervals are more useful."],
  ],
  primers: [
    ["Greedy chose 3 primers and the best answer is 2. What went wrong?", ["The first pick looked best but overlapped badly with what was needed later", "Greedy does not cover every target", "The largest primer is never part of a good answer"], 0, "Greedy never takes back a choice. Its cover is still complete, only larger than needed."],
    ["The largest gain Δ is 8. What does the bound 1 + ln Δ promise?", ["Greedy uses at most about 3.1 times the best number", "Greedy uses at most 8 primers", "Greedy finds the best answer"], 0, "ln 8 is about 2.08, so the factor is about 3.08. In practice greedy usually does much better."],
  ],
  impute: [
    ["Why does the row average do badly on a gene that changes a lot between samples?", ["It ignores which sample is missing", "It uses too few genes", "It gives far genes too much weight"], 0, "The average is the same whichever column is missing. Similar genes show what usually happens in that column."],
    ["What happens if K is as large as the number of genes?", ["The estimate is always better", "Unlike genes dilute the useful ones", "It becomes the row average"], 1, "The weights still favour near genes, but many unrelated ones pull the estimate towards their own values in that column."],
  ],
  meta: [
    ["Two studies each give p = 0.05. What does Fisher’s method give?", ["0.0025", "About 0.017", "0.05"], 1, "Multiplying them gives 0.0025, but a small product is easier to get by chance than it looks. The chi-square with 4 degrees of freedom accounts for that."],
    ["Two of the four labs reused the same tissue samples. Is the combined p-value still valid?", ["Yes, more data is better", "No, the method assumes independent studies", "Yes, if both used the same platform"], 1, "The same accident would count twice, making the result look stronger than it is."],
  ],
  phase: [
    ["A person has 1 site where the copies differ. How many haplotype pairs fit?", ["1", "2", "4"], 0, "2⁰ = 1. With one differing site, it doesn’t matter which copy you call first."],
    ["Which of these makes phasing easier?", ["More sites where the copies differ", "A population with a few common haplotypes", "Testing each site in a separate experiment"], 1, "If few haplotypes are common, few of the possible pairs are plausible."],
  ],
  partners: [
    ["Protein X is present in all 10 genomes. What does its profile say about its partners?", ["It partners with everything", "Nothing: a constant profile carries no information", "It has no partners"], 1, "Its mutual information with every profile is 0. You need variation to see things vary together."],
    ["Two unrelated proteins can still have closely correlated evolutionary distances. Why?", ["They share the same species tree", "They have the same length", "They are on the same chromosome"], 0, "All proteins in the same species share that history. Better methods subtract it first (page 470)."],
  ],
  slice: [
    ["What does seq[3:6] take?", ["Letters 3 to 6, counting from 1", "Letters 4, 5 and 6, counting from 1", "Three letters, starting from the sixth"], 1, "The marks 3 and 6 lie after the third and the sixth letter, so you get letters 4, 5 and 6: the second codon."],
    ["seq has 9 letters. What does seq[7:20] do?", ["It stops with an error", "It returns the last two letters", "It returns an empty string"], 1, "A slice past the end simply stops at the end. A single index such as seq[20] would be an error."],
  ],
  sets: [
    ["Which genes changed in the second experiment B but not in the first, A?", ["A - B", "B - A", "A ^ B"], 1, "Start from the set you want and take away the other. A ^ B would also include genes found only in A."],
    ["A has 5 genes, B has 4, and 2 are in both. How many are in A | B?", ["9", "7", "3"], 1, "5 + 4 counts the shared genes twice, so take away 2."],
  ],
  codons: [
    ["One letter is deleted near the start of a gene. What happens to the protein?", ["One amino acid is lost", "Every amino acid after that point can change", "Nothing, codons adjust themselves"], 1, "The reading frame shifts by one, so all later codons are read differently. This is a frameshift."],
    ["A change from GCC to GCA is found. Both mean alanine. What kind of mutation is it?", ["Silent", "Missense", "Nonsense"], 0, "The DNA changed but the protein did not."],
  ],
  charge: [
    ["When is get(key, 0) a poor choice?", ["When a missing key would mean a mistake you want to hear about", "When the dictionary is large", "When the values are not whole numbers"], 0, "CHARGE[key] stops with a KeyError. If a missing key should never happen, that error helps you."],
    ["A protein has 6 K, 4 R, 5 D and 3 E. What is its charge, roughly?", ["+2", "+18", "−2"], 0, "6 + 4 positive charges, 5 + 3 negative ones: about +2."],
  ],
  window: [
    ["How many windows of length 15 fit in a protein of length 40?", ["25", "26", "40"], 1, "40 − 15 + 1 = 26. The first starts at 0 and the last at 25."],
    ["Which stretch is best for a primer?", ["LSRLS", "MWKFW", "GAVTP"], 1, "Its codon counts are 1, 1, 2, 2 and 1. Leucine, serine and arginine have 6 each, and G, A, V, T and P have 4."],
  ],
  regex: [
    ["What does AT{3} match?", ["ATATAT", "ATTT", "AT, three times anywhere"], 1, "{3} applies only to the letter just before it. To repeat the pair, write (?:AT){3}."],
    ["findall reports 2 matches for ATA in ATATATA, though ATA starts at 3 places. Why?", ["Matches don’t overlap", "The pattern is wrong", "It ignores the end of the sequence"], 0, "After one match ends, the search goes on from there. The middle ATA shares letters with both others."],
  ],
  digest: [
    ["A circular plasmid is cut at 3 places. How many pieces?", ["2", "3", "4"], 1, "The first cut only opens the ring. Each further cut adds a piece, so pieces equal cuts."],
    ["Two bands: one 300 letters, one 600. Which is further from the well?", ["300", "600", "The same"], 0, "Smaller pieces move through the gel faster."],
  ],
  melt: [
    ["By the quick rule, what is the melting temperature of ATGCATGC?", ["16 °C", "24 °C", "32 °C"], 1, "4 letters are A or T and 4 are G or C: 4 × 2 + 4 × 4 = 24."],
    ["You add salt to the reaction. What happens to the melting temperature?", ["It rises", "It falls", "It stays the same"], 0, "Positive ions screen the negative charges of the two strands, so they repel each other less. Move the salt slider to see it."],
  ],
  index: [
    ["A genome doubles in length. How many more steps does the halving search need?", ["One", "Twice as many", "None"], 0, "Each step throws away half of the table, so doubling the table adds a single step."],
    ["Why do all copies of a word stand next to each other in the table?", ["The endings are in alphabetical order", "The copies lie close together in the genome", "The table is sorted by position"], 0, "Endings that begin with the same letters sort together, wherever in the genome they start."],
  ],
  place: [
    ["A read may have up to 2 mismatches. Into how many pieces do you cut it so that one must be perfect?", ["2", "3", "4"], 1, "Two mismatches can spoil at most two pieces, so the third is untouched."],
    ["You want to find SNPs, and a read fits equally well in two places. What is the safest choice?", ["Place it at random", "Report both places", "Leave it out"], 2, "A read in the wrong place brings the letters of the other copy with it, and they look like variants."],
  ],
  pileup: [
    ["Ten reads differ from the reference, all on the reverse strand. The forward reads agree with the reference. What is most likely?", ["A SNP", "A systematic error", "Contamination"], 1, "A real variant is in both strands of the molecule, so forward reads should show it too."],
    ["Why remove PCR copies before looking for SNPs?", ["They hold more errors than other reads", "They repeat one molecule’s error as if it had been seen many times", "They can’t be placed on the reference"], 1, "One mistake in one molecule should count once, however often that molecule was copied."],
  ],
  skim: [
    ["Between two sites marked A lies one with no reads. What do you fill in?", ["A", "B", "E"], 0, "Crossovers are rare, so neighbouring sites almost always come from the same parent."],
    ["Ten offspring all show genotype A at one SNP. What should you suspect?", ["The SNP is false", "All ten plants are contaminated", "The depth is too high"], 0, "A real difference between the parents should split the offspring about half and half. Ten alike by chance happens about once in 500 times."],
  ],
  kmers: [
    ["You make k longer. What happens to an old copy with many changed letters?", ["It gets easier to find", "It gets harder to find", "Nothing changes"], 1, "Each changed letter spoils every word that crosses it, and longer words cross more letters."],
    ["For a genome of n letters, about how often does one given word of k letters turn up by chance?", ["n/4ᵏ times", "n/k times", "4ᵏ/n times"], 0, "There are 4ᵏ different words, and the genome has about n places to start one."],
  ],
  jump: [
    ["The two LTRs of one element are identical. What does that suggest?", ["It jumped recently", "It is very old", "It can no longer jump"], 0, "Both ends are copied from the same template during the jump, so they start out equal and drift apart later."],
    ["You are looking for a family of elements that nobody has described. Which search can find it?", ["By similarity to known elements", "By structure"], 1, "A structure search needs only the landmarks. A similarity search needs a known relative."],
  ],
  splice: [
    ["Why does a normal aligner fail on a read that crosses a splice junction?", ["The intron is in the genome but not in the read", "RNA reads have no quality scores", "The read is too long"], 0, "The two halves of the read lie an intron apart in the genome, so no single stretch matches."],
    ["Two reads of 12 letters cross a junction, one cut 6 + 6 and one cut 11 + 1. Which is easier to place?", ["6 + 6", "11 + 1", "Both the same"], 0, "A piece of one letter fits in about a quarter of all places. Six letters are much more telling."],
  ],
  express: [
    ["Genes X and Y have equal read counts. X is 1 kb long and Y is 3 kb. Which has more copies of its message?", ["X, three times as many", "Y, three times as many", "They are equal"], 0, "Y’s long message gives three reads for every one from X, so equal counts mean fewer copies of Y."],
    ["A gene has 500 reads, its transcript is 2 kb long, and the sample has 10 million mapped reads. What is its FPKM?", ["25", "50", "250"], 0, "500 / (2 × 10) = 25."],
  ],
  terms: [
    ["A gene is filed under stem internode. Should a search for shoot axis find it?", ["Yes", "No"], 0, "A stem internode is part of a stem, and a stem is a shoot axis, so the links lead there."],
    ["Why not simply search for the word in the text?", ["Text search is too slow", "Different people use different words for the same thing", "Words can’t be stored in a database"], 1, "An ontology gives each thing one name and number, and keeps the other words as synonyms."],
  ],
  assembly: [
    ["Protein A meets B, B meets C, but A and C never meet. What is the simplest order?", ["A leaves before C arrives", "A and C join together", "B arrives last"], 0, "B overlaps both of them, and A and C don’t overlap each other, so one is gone before the other comes."],
    ["No order fits your network. What should you suspect first?", ["The assembly line doesn’t exist", "The experiment missed an interaction", "Two proteins are the same"], 1, "These experiments miss many contacts, and a single missing one is enough to break every order."],
  ],
  genetree: [
    ["A split in the gene tree and one of its children land on the same point of the species tree. What happened?", ["Two species parted", "The gene was duplicated", "The gene was lost"], 1, "No species formed between the two splits, so the extra split must be the gene copying itself."],
    ["A gene tree disagrees with the species tree. Does that prove the gene tree is wrong?", ["Yes", "No"], 1, "Duplication followed by loss gives a correct gene tree that differs from the species tree."],
  ],
  nearmiss: [
    ["Why must you fix the size of the cluster?", ["The empty set would always win", "Large sets take longer to draw", "Genomes differ in length"], 0, "An empty set has nothing missing and nothing extra, so it costs 0."],
    ["You make missing genes more expensive than extra ones. What happens to the stretches?", ["They tend to get longer", "They tend to get shorter", "They stay the same"], 0, "It now pays to stretch further and take in strangers to reach one more gene of the set."],
  ],
  tiling: [
    ["A repeat of 200 letters lies between two unique pieces of 400. Tiles must be at least 500 long. What is best?", ["Leave both pieces out", "One tile of 1,000 across all three", "Two tiles of 400"], 1, "The tile earns 800 and pays 200, a total of 600. The pieces alone are too short."],
    ["When is it not worth crossing a repeat?", ["When it is longer than the piece you gain", "When it lies near the end", "Never"], 0, "Each repeat letter costs as much as a unique letter earns."],
  ],
  motif: [
    ["The search settles, but on a poor word. What do you do?", ["Start again from other places", "Run it longer", "Make the sequences longer"], 0, "Once settled, no single move helps, so only a different start can lead somewhere else."],
    ["Why is one window left out before its new place is chosen?", ["To save time", "So that it doesn’t vote for itself", "Because it has errors"], 1, "If its own letters were counted, its old place would look better than it deserves."],
  ],
  chip: [
    ["Two neighbouring spots are lit at exactly the same steps. How many risky borders lie between them?", ["None", "One for each step", "One for each letter"], 0, "A border is risky only when one side is lit and the other is dark."],
    ["What does moving the probes to other places change?", ["The probes themselves", "Only who is next to whom", "The order of the letters"], 1, "Every probe is still made in the same steps. Only its neighbours change."],
  ],
  risk: [
    ["You test 100 variants, none linked to the disease, at p < 0.05. How many will look linked, on average?", ["None", "5", "50"], 1, "Each has a 5% chance of passing by luck, and 100 × 0.05 = 5."],
    ["Neither variant stands out alone, but the pair does. What does this show?", ["The data are wrong", "Testing one at a time can miss a cause", "Both variants are harmless"], 1, "Some effects appear only in combination, and single tests can’t see them."],
  ],
  carbon: [
    ["Four carbons in a row have three bonds. What is the Wiener index?", ["6", "9", "10"], 2, "Cutting each bond gives 1 × 3, 2 × 2 and 3 × 1, and 3 + 4 + 3 = 10."],
    ["Two molecules have eight carbons each. One is a long chain, one is compact. Which has the larger index?", ["The chain", "The compact one", "Both the same"], 0, "In a chain the carbons lie further apart, so the sum of the distances is larger."],
  ],
  molsearch: [
    ["Your piece contains nitrogen. The fingerprint of a molecule says no nitrogen. What now?", ["Check it atom by atom", "Rule it out", "Count it as similar"], 1, "A piece can’t be inside a molecule that lacks one of its atoms."],
    ["One molecule has 3 squares filled, another has 2, and they share 2. How alike are they?", ["2/3", "2/5", "1"], 0, "Shared squares divided by squares that either has: 2 / (3 + 2 − 2) = 2/3."],
  ],
};
