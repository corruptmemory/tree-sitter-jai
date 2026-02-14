# General observations

I've been observing your progress and there are a few notes you should consider:

* You've been making progress, but haphazardly.  One step forward 2 steps back.
* The iteration cycles are tool long.  We need a better overall strategy to improve the iteration speed.
* You keep finding "surprises" in your understanding of the Jai programming language, we need a better way to close your knowledge gap.

# The plan

# Deep Jai knowledge

The goal of this step is to get your knowledge to the point where you stop "seeing" novel constructs in the Jai programming language while you consider making the tree-sitter grammar.  All the relevant constructs will be readily at hand.

## Make your Jai skill as robust as practical

**COMMON TO ALL SKILL BUILDING ON JAI FROM HERE ON OUT**: All skill notes will indicate the Jai version (jai-linux -version) the note was acquired on.  This will be essential for tracking the evolving nature of the Jai programming language.  This "deep Jai knowledge" task will need to be refreshed thoroughly with each release!

1. Annotate all of the cheat-sheet entries with the Jai version when you entered the note.
2. Build a comprehensive compendium/catalog of working Jai code snippets.  And by working I mean that you have proven that you can compile the snippet. Every entry in the cheat-sheet should be represented in the compendium.  Compendium snippets must include at least the following information:
    a. The version of the Jai compiler this snippet has been proven to compile with
	b. The OS/architecture the snippet has been proven to compile against
	b. The source, or sources in the Jai distribution that inspired the snippet
	c. The use-case or cases (a single snippet can, and often will demonstrate multiple features from the cheat-sheet) that are on display in the snippet
	d. NOT ALL SNIPPETS WILL COMPILE ON ALL OS/ARCHITECTURES -- Intelligently wrap code in static ifs for conditional compilation
	e. Not all snippets may be compilable at all. This can occur with `#foriegn` imports from system libraries -- not all such libraries will be available in all environments.  Do your best, but I understand there are limits.
3. Loop through all available Jai source code in the Jai distribution iteratively (with a limit of 15 iterations before giving up) looking for "novel" constructs you don't see in your cheat-sheet and are missing from the "compendium/catalog".  When novel items are found: capture (following the rules), prove you can compile the new/altered compendium entries and repeat (until the iteration limit is exhausted).

All of the above should be part of your Jai skill.  Non-negotiable.  We cannot afford (literally ;-D ) you to keep discovering features about Jai as you go.

## You need to develop a DEEP tree-sitter skill

Firstly build out a thorough tree sitter skill bases on everything you've learned to date. 

Now, your work keeps running into the same bottlenecks:
1. The grammars expand to too many states
2. The parser generation time seems excessive (at least to me)

We need to do something to fix the above

If you look in a neighboring directory (../jai-ts-mode) you'll see a file called `clone-references.sh`, that a different version of you made to capture "study material", you need to do the same, but for tree-sitter.

1. Download (git clone) the complete tree-sitter documentation: https://github.com/tree-sitter/tree-sitter.  Thoroughly study this documentation. Compare what you learn here to your own notes (CLAUDE.md and the new skill you created) and revise as needed.  I suggest you iterate on this several times (3?) to ensure that your CLAUDE.md AND your skill is "robust" regarding it's basis on documentation.
2. Thoroughly catalog known issues in your CLAUDE.md/skill -- do this by extracting everything you can from the tree-sitter issue tracker.  Iterate on this say 3 times to make sure that your working knowledge of what does and does not work (or, EVEN BETTER, known work-arounds!) is robust.
3. Create a comprehensive study library.  You already know I cloned a number of sample `tree-sitter` grammars next door in `../tree-sitter-projects`.  You can copy those into your library, but you need to go "shopping" for more interesting ones that you can learn from.  Add those to your library.  For each entry in the library:
    a. Build the grammar with the `tree-sitter` I installed via `cargo`
	b. Examine the state counts and compare that to the grammar definition, anything interesting?  Did the definers of the grammar do any interesting/useful tricks to avoid state explosions?
	c. Keep track of the time it took to run the parser generator, compare that between grammars and the Jai grammar you're working on.  Take note of the differences and potential strategies employed to decrease generation time and state count.
	d. LEARN, LEARN, LEARN!
	e. Iterate the above several times (say 5) and each time add more knowledge to your CLAUDE.md and skill

## We can now return back to the Jai tree-sitter work.

Now we get to apply your new found wealth of knowledge from "Make your Jai skill as robust as practical" and "You need to develop a DEEP tree-sitter skill."

1. Instead of piping the Jai source files to test the parser, you should now be in position to just "speculatively" fill out all the tests and highlight tests you could want.  The results of the "Make your Jai skill as robust as practical" should give you everything you need to do this at this point.  Go for it!  Many tests will fail.  Mark them "skip" with a note saying you'll get to it.
2. Again, with everything from "Make your Jai skill as robust as practical" and your new-found insights/techniques/tricks/known limitations/work-arounds from "You need to develop a DEEP tree-sitter skill" do a DEEP THINK on the current grammar you have. How can it be restructured to get around the impediments you keep encountering?  Iterate on this, and remember to document your findings thoroughly.  Keep building towards "master tree-sitter builder" level.
3. Get the tests passing, or, as in your judgment leave them "skipped" (with note) because there's no way to make progress.  Such is life.
4. Go back to feeding in sample Jai source code.  Pick your fights and win where you can and fix, but I get it, in the end we might not be able to get it all.

Make sense?
