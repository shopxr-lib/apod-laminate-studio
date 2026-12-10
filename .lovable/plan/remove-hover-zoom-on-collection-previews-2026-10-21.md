## Remove hover zoom on collection previews

Delete the rule in `src/styles.css` (line 187) that scales pattern artwork by 2.5% on hover:

`.pattern-image:hover .artwork {transform:scale(1.025);}`

The pattern cards on the collection page will then stay still when the cursor moves over them. Nothing else changes.
