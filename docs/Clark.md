# What Clark sent

Recorded from the emails Leon pasted into the working chat. Clark's words are quoted. Anything Leon added in the same message is marked as Leon's note. The revised quote that answers the December 5 email is `docs/PickPilot_Phase1_Revised.pdf` on the machine where it was written. That PDF is not in git. The terms below are the ones in it.

The older write-up in `docs/Phase1_Proposal_Response.md` is the November draft. It is not this agreement.

## December 2, 2026: the design revision

Clark, after a call. He was leaning toward Leon's visual direction.

> Thanks again for the call. I'm leaning toward your visual direction because it feels more individual and closer to the futuristic identity I want for the platform.
>
> For this next revision, I'd like to keep that character and make the experience easier for someone opening the site for the first time. The main feedback I'm getting is that people find the simpler presentation easier to understand immediately.

He asked for these changes, in his order:

1. **One clear focus per screen.** On Games, finding a matchup and understanding its odds. On Players, understanding the selected player, market, and chart. Fewer equally prominent panels. Deeper research stays available, with the most useful information first.

2. **More room for the player chart.** The Studio player layout felt crowded between the player list, the full list of prop markets, the chart, and the slip. He liked the Classic player layout, with stat choices above a larger chart, and asked to bring that structure into the stronger visual direction. Keep the player list compact. Put the selected market's controls together above the chart. Make the complete markets list expandable, or put it in a separate view.

3. **A simple chart by default.** At first glance, a new person should see which player and statistic, the selected line, the selected period (such as the last 10 games), the average for that period, and how many games finished over or under the line. Start with the game bars and the prop line. Opponent defense, minutes, shot attempts, and other overlays stay available as optional controls with clear labels. Put the hit rate and the sample in one place, for example "8 of 12 games over 28.5 points".

4. **Odds that can be read.** Spread, Moneyline, and Total stay clearly labeled and aligned. Show the sportsbook beside the price. The green best-line mark needs enough context that someone knows what it means and which book offers it. Each matchup gets an obvious "View matchup" or "Research matchup" button. Opening research and adding a pick to the slip should feel like two different actions.

5. **Secondary panels that get out of the way.** The empty research slip takes room, particularly in Studio. Make it collapsible, with a clear button and a pick count, and let it open when needed. Stand Outs should be a few relevant positives and concerns tied to the current game or the selected player market. More can expand. A percentage or grade should name the market and the sample it describes.

6. **Readable, without losing the identity.** Keep the distinctive heading type and the team-color accents. Player names, odds, descriptions, and controls need size, contrast, and spacing that are easy to read. Avoid cutting off player names. Selected tabs and filters should be obvious. Explain abbreviations and grades a new user might not know.

7. **One path through the research.** The same labels for Games, Players, and the main actions. The path is: choose a game, view the matchup, choose a player, select a stat and time window, understand the chart. Keep the current game and player visible, and keep selections when moving back. On a matchup, clear shortcuts for odds, lineups, injuries, and team comparison. The Broadcast map could stay as a smaller supporting feature, or as an optional travel and schedule view. The main research comes first in the default layout.

8. **One experience on desktop and phone.** For the review, one consistent direction across Games, a matchup, and a player research screen. Keep the originality and the futuristic feel. The core information should be understandable without a walkthrough.

Leon added, in his own words, when he pasted that email: the site felt too digital, too dark, and too confusing. He wanted it a little more like the Ronas sketches, easier to read and follow, while keeping his own character. He pointed at [the Ronas sketch](https://betting-research-sketch.pages.dev/) and [pickpilot.ronas.cloud](https://pickpilot.ronas.cloud/). He asked for the same flow on every design, with each design keeping its own style, and to start with Studio.

Later in the same stretch of work, Leon reported these preferences as Clark's. They were not in the email above:

- He really liked the Broadcast map, and liked the Broadcast style.
- He likes the Studio design and the Studio font as the base. Games stays as Studio has it.
- Of the color sets, he likes Classic's Original and Harbor best, and those two are the ones Studio should switch between.
- He liked the lineups screen. Under the main lines, Lineups can show the current layout or the Broadcast court.
- The simple main lines are enough. The "Period lines and trends" block on odds comes out.
- He sent an example of shot zones that was easy to read, with simple colors and shades of orange and yellow rather than only red, and asked for that kind of reading on all three designs.

## December 5, 2026: he wants to proceed

Clark, after the revisions.

> Thanks for sticking with the revisions. I like that your work has its own identity, and I'd like to see if we can build on it with February 20 as our launch target. I'd bring in a hands-on product designer on my side to work directly with you on how the NBA Games and Players screens look and read, especially on a phone. You'd lead engineering, data integration and delivery, and I'd make the final calls on design so you get one set of feedback.
>
> For the $35,000 Games and Players build, here's the payment structure I'd propose:
>
> $10,000 at kickoff for a standalone first milestone. Together we'd deliver a clickable desktop and phone flow from the slate to a matchup to a player prop. I'd like the editable designs and prototype in our workspace, plus your confirmation of what the NBA feed covers, what it costs and what we can display to paying members. Any design trial fee due would count toward this $10,000.
>
> $7,500 after we approve a working private beta. We can use Games and Players on desktop and phone with the agreed live NBA data, including odds, props and lineups, and test sign-in and paid access end to end.
>
> $17,500 when the approved NBA site goes live. The additional $3,000 for accounts, memberships and Stripe would follow your proposal if paid access goes live on February 20. Can you spell out how that $3,000 would be handled if the date moves?
>
> We'd decide whether to authorize the rest of the build after reviewing the first milestone. Could we aim for December 18 for the design review and February 5 for the beta? Let me know what kickoff date and feedback turnaround you'd need, and whether you're comfortable working directly with the designer. I'd also like your take on testing for the 5,000–10,000 simultaneous users we've discussed and whether that changes the cost.
>
> If that structure works for you, please send over a revised Phase 1 proposal with the milestones and dates you can commit to.

## What the revised quote answers

Leon accepted the structure and wrote it into the December 5 quote. These are his commitments, not extra requests from Clark.

- Phase 1 is NBA Games and Players, on desktop and phone. Launch target February 20, 2027. Other sports, News, and Ask Pilot wait.
- Clark brings the designer and makes the final design calls. Leon leads engineering, the data, and delivery.
- Work starts December 8, 2026. The first milestone is reviewed December 18 if the designer is in the working file on December 9. Phone layouts for the slate, the matchup, and the player prop are part of that review.
- **$35,000** for Games and Players, fixed if a date moves. It splits as **$10,000**, **$7,500**, and **$17,500**.
- The **$10,000** is due January 4, not on kickoff day. The design trial is included in it and is not a second bill. The quote does not name the trial's own dollar amount.
- The private beta starts February 5 and is paid that day: **$7,500**. Live odds, props, and lineups, sign-in, and Stripe in test mode.
- Launch starts February 20 and is paid that day: **$17,500**. That is the accepted beta going live, not a second build.
- The **$3,000** for live sign-in, memberships, and Stripe is separate. It is paid on launch day when the deadlines on Leon's side were met, progress was reported, and a straight note went out when a decision was needed. If a date moves because Leon raised it early and they agreed, the payment moves with the launch. If a deadline slips because he went quiet or did not show the progress, the $3,000 does not have to be paid.
- February 5 and February 20 hold if the first milestone is accepted by December 22 and the data accounts are open by January 6. A late decision, design delivery, or vendor account moves every later date by the same number of days.
- After the first milestone, either side can stop. The $10,000 covers that milestone in full. Clark decides whether to authorize the rest.
- Feedback stays a working relationship. Faster feedback helps the build move. A new module or a new data source gets written down so the dates and the price stay clear.
- Monthly costs are estimates for after the site is fully live, and they can change. Services **$639** (data $300, extra sportsbooks $59, hosting $70, headshots and logos $210). Maintenance **$800**, Leon staying on a live site. NBA slate health **$150 to $300**. Monthly total **$1,589 to $1,739**. Stripe's fee (2.9% + 30¢, plus 0.7% on a subscription) comes out of the member's payment and is outside the build price.
- Five to ten thousand people on the site at once does not change the $35,000. The load test starts on the free allowance. If those runs are too short to be confident the site will hold, a longer hosted test may be a one-time bill in Clark's name, about **$200 to $500**. A larger hosting plan, if the test calls for one, is a separate vendor bill in his name.
- The first 30 days of fixes after launch are included. After that, the $800 a month is the ongoing care.
