# Splicecheck

[Open the context deck](https://halihalibt.github.io/splicecheck-genlayer/) · [Studionet evidence](evidence.json)

A producer cuts a short quote from a public transcript. A second editor needs to see whether the excerpt changes the speaker’s position. Splicecheck binds each review to exact line numbers on an immutable transcript. Anyone can check a new range, and the publisher can permanently close submissions while preserving the review history.

## Try the deck

Open **Night service**, a fictional broadcast written for this example. Select **2-2** and listen to the cancellation claim. Press **+ Context** to bring in the correction, then listen again. Select **4-5** to see a self-contained excerpt. The reels use browser speech synthesis. The bars are a text-based line selector. No original audio is uploaded.

Pick one line or two endpoints, then choose **Check this cut**. Connect a funded Stable Studionet wallet and review the fee. The deck tracks the submitted hash, waits for finality and reads the tape back. Resume a paused receipt without signing again. Use **New tape** to publish your own public English material. The first detected injected wallet is used.

## Why consensus matters

A substring check proves the quote appears in the transcript. It cannot tell whether the speaker immediately refuted it. [The contract](splice.py) runs an independent semantic comparison on each participating validator. Agreement requires the same verdict and the same decisive omitted line. The contract bounds that line outside the cut. It derives the evidence text from the registered transcript. Explanations are leader commentary and may vary.

| Decision | Interpretation | Evidence |
| --- | --- | --- |
| REVERSED | Speaker corrects or rejects the apparent claim | Omitted line |
| QUALIFIED | Material caveat, attribution or uncertainty is lost | Omitted line |
| CLEAR | Meaning survives the edit | No anchor |
| UNSURE | Insufficient context | No anchor |

A tape accepts 3–16 nonempty lines of up to 300 characters each, 3,200 characters total. Full-tape, duplicate and closed-tape submissions revert. The publisher address identifies the submitter. Authenticity, voice identity, publication rights and real-world accuracy remain editorial responsibilities. Misleading input or adversarial text can affect model judgments. All submitted text is public.

## Reproduce

Use Node 24 with `npm ci`, then `npm run dev` or `npm run build`. Run `npm run verify` to check the published receipts and final state without a signing key. The bundled example is available while the live read loads. New decisions require a live tape.

Stable Studionet 61999 · https://studio.genlayer.com/api · `0x15b09Cda5789491b1Ec1D78A2497178109375D3F`

For a separate deployment, supply a funded test key as SPLICE_KEY to `node deploy.mjs`. The published client and fixtures target the address above.

## Recorded trial

The transaction list is ordered by deployment, publication, lines 2–2, lines 4–5 and lines 2–3. The first four calls used a Studionet SDK signer. For the fifth, Chromium loaded the production build locally, selected **+ Context** and submitted through an injected EIP-1193 test provider with a real test key. Including the correction changed the result from REVERSED to CLEAR. Read the leader by its mode in the receipt array. A validator entry marked idle can report ERROR independently of the successful leader execution and majority result, as in the 4–5 receipt.
