---
title: "how i built a 39 kb model to read messy tables"
category: "Technology & AI"
date: "12-28-2026"
description: "two nights spent getting html and pdf tables into json, and a fairly long detour through stdout."
---

# how i built a 39 kb model to read messy tables

there’s a pdf on my laptop that has 17 tables in it. if i ran our parser and wrote the output to a file, i got all 17. if i piped the output into another program, i got **two**.

by the time i figured this out i’d already spent a night training a model on the tables that had made it through the pipe.

i called it [tablextract](https://tablextract.context.dev/). it takes an html page or a pdf and gives you back the tables as json, right in your browser.

[[tx:demo]]

a few days before christmas i saw [tae kim](https://x.com/taehkimmm) had trained a [29 kb model](https://webxtract.taekim.dev/) to pick the article out of a web page. he’d been inspired by [shu ding](https://x.com/shuding), who’d managed to fit a model inside a font file.

you passed it some html and a few milliseconds later you had the article. i wanted that for tables at [context](https://context.dev).

i gave myself 30 kb. as you can tell from the title, there was some negotiation.

## a small problem with 143

in the café example above, 143 is the number of espressos sold in the second week. you know this because your eye goes up to *week 2*, then across to *espresso*. you probably also noticed that *week* sits above two columns and belongs to both.

i wanted to keep all of that information when i turned the table into json. try changing 143 below, then take away the header tags.

[[tx:play]]

on an orderly web page, the person who wrote the html has already done a fair amount of the work for you. on a financial statement filed with the sec, that person may also have decided the dollar sign deserves a column of its own.

i’d trained a small neural net before, on **6,194 yc company names**, to generate [more yc company names](https://github.com/aadithyanr/yname). one convenience of asking a model to guess the next character in a word, which i hadn’t fully appreciated at the time, is that you already have the next character.

i had no such luck with the tables.

## who decides what a header is?

i had two open weight models, gpt‑oss 120b and qwen3 235b, label the rows independently. on html they agreed about **95%** of the time. i left the rows they disagreed on out of training.

qwen had a habit of looking at a row like `full name | yuki inoue` and deciding it was a header. a couple of sentences in the prompt helped. getting qwen to agree with itself was a little harder. on a batch of particularly troublesome tables, the same prompt at temperature zero, routed through different providers, gave me the same labels **83% of the time**.

the mistake that took me longer to spot was mine.

hitab comes with labels, so i’d written a converter for it. imagine a list of the busiest airports in the world, with the rank in one column and the airport in the next. my converter had made the rank a parent of the airport sitting right beside it. further down, a perfectly reasonable bit of code saw a row with children and marked it as a total.

i’d done this to roughly **23,000 rows**.

[[tx:progress]]

## what fits in 39 kb

for each row i calculate 130 numbers. how much of it is numeric, how far the text is indented, whether it’s bold and how common any of that is in the rest of *this particular table*.

my favourite check is to add up the numbers in the rows above and see if you get the number in this one. people have a surprising number of ways of writing “subtotal”.

i used lightgbm to train small decision trees on those features. they help decide what each row and column is doing. once i know that, ordinary javascript can put 143 under the right heading.

[[tx:pipeline]]

the first model weighed **48 kb**. cutting trees to get under 30 kb hurt the score. increasing the learning rate from 0.08 to 0.25 got me a slightly better model than the one i’d started with, at a little over half the size.

[[tx:size]]

i trained in python and wrote the runtime in javascript. i could now give both programs the same inputs and insist they agree on every prediction.

they didn’t. rounding the leaf values using one scale for the whole model had cost me precision on a few rare classes. giving each tree its own scale fixed it. the two implementations of the feature code also agreed on **413,982 out of 413,982** test vectors.

the weights are still in a file called `cursed.bin`.

## back to the pipe

for pdfs i’d ported the parser we use at context. i expected to spend some time tracking down small differences between the two versions. instead the port gave me almost four times as many tables.

what finally gave it away was *which* tables were missing. if the old export had two tables and the new one had seventeen, the two i already had were always the first two.

the exporter called `process.exit()` right after writing to stdout. on my mac, writes to a pipe were asynchronous. the process was quite happy to exit with the rest of the pdf still waiting to be written.

**17,928 tables**, or 73% of that first export, had gone missing. with the exporter fixed, the two parsers agreed on all 24,584 tables across 1,512 pdfs.

agreeing, of course, still left open the possibility that both were wrong.

![the sideways jimmy john’s nutrition guide, with its rotated headers marked](/img/blog/tablextract/jimmy-johns.png)

jimmy john’s lists eleven nutrients for each of six bread options. the parser lost the rotated headers. i was left with over a thousand numbers and no idea how much sodium was in my sandwich.

## the two nights

during the day i wrote down what i wanted to try, how much it could cost and what would count as an improvement. overnight i had coding agents collecting tables, running the labelling jobs, training models and going through the worst errors. every job had to be resumable. i wanted to be able to read one file in the morning and know what had happened.

at 3am on the second night my laptop was at **1%**. i’d remembered to disable sleep and forgotten to plug it in.

over two nights we ran **192 training jobs** and spent a little over $400 on openrouter and the coding agents, excluding context credits. the final model, with support for pdfs, came to **39,890 bytes**.

## the test i liked best

i took 198 web tables and rendered them a second time without `<th>`, `<thead>`, bold text or styling. i kept the words, the numbers and the merged cells.

![cell f1 before and after stripping header markup from the same 198 tables](/img/blog/tablextract/markup-stripped.png)

pandas went from **0.374 to 0.017**. tablextract went from **0.891 to 0.881**. i’d done the same thing to a lot of the training tables, so the model had some practice.

we scored the finished records using cell f1. for 143 to count, it had to come back with the right row and column labels. returning a wrong value and leaving one out both hurt the score.

[[tx:benchmarks]]

on **195 pdf tables**, tablextract scored **0.779**, claude haiku 5.5 scored 0.691 and gpt‑6 luna scored 0.685. on 30 tables from sec filings we scored **0.806** and pandas scored **0.019**.

claude opus, gpt‑6.3 and gemini 4 made the answer keys for the web and pdf tests. i only scored rows where all three agreed, so some ambiguous rows went unscored. some of the models in the comparison also helped write the answers.

our parser picked the pdf table regions, and the scoring rules follow our conventions for writing out records. both give us an advantage.

on one cpu thread, the median was **1.14 ms for html** and **42 ms for pdf**, including parsing. the hosted tools’ times include the network trip.

[[tx:speed]]

## where i’d still use something else

if you need the exact grid of cells in a pdf, the dedicated document tools did better on all four structure tests. for a scan you’ll need ocr first.

[[tx:losses]]

there’s a clinical table where “cyp 2d6” wraps onto a second line. claude haiku got a perfect score on it. we got zero.

haiku could see the page. by the time my model got a look at it, the parser had already turned the second line into a new row.

i’d written a test to check that python and javascript agreed on 413,982 inputs. for the longest time i didn’t have one that counted the tables coming out of a pipe.

[try tablextract](https://tablextract.context.dev/) · [source on github](https://github.com/context-dot-dev/tablextract)
