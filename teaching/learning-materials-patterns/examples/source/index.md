
---
{"title":"Learning materials in practice","intro":"Try the patterns with short sample lessons. Each example links to the original decision and tells you what to look for."}
---
<section class="major" aria-labelledby="demos">
<h2 id="demos">Try the examples</h2>
<p><strong>$full of $total cards demonstrated.</strong> $limited have a partial example or a simulation with its limits explained below.</p>
<div class="grid">$demos</div>
</section>
<section class="major" aria-labelledby="coverage">
<h2 id="coverage">All $total cards</h2>
<p>Status comes from the skill’s catalogue. It records the state of the source decision.</p>
<table><thead><tr><th scope="col">Card</th><th scope="col">Status</th><th scope="col">Example and scope</th></tr></thead><tbody>$rows</tbody></table>
</section>
<section class="major" aria-labelledby="gaps">
<h2 id="gaps">Where the skill fell short</h2>
<p>The excerpts below are from the cards. The proposed changes would make the decisions easier to implement and verify.</p>
$findings
</section>
<section class="major" aria-labelledby="gallery-handoff">
<h2 id="gallery-handoff">Linking from the original gallery</h2>
<p>The gallery generator renders only its existing fields and ignores a new <code>demo</code> field. A follow-up can teach <code>render_card()</code> to render an optional demo link, using <code>../../examples/&lt;page&gt;.html#&lt;card-id&gt;</code> from <code>assets/gallery/index.html</code>, then regenerate the gallery. The coverage table links to every original card now.</p>
</section>
