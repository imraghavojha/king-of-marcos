# Which pairs of rooms can be entered, what is behind their doors, and where somebody broke through from one to the next. Runs inside plan.py.
# STATE: b stripped for the holidays, h left in a hurry, l lived in. NAME is what the place is called.
FLOORS_ = ("cellar", "garden floor", "lawn floor", "third floor", "top floor")
STATE, TITLE, KNOCKS = {}, {}, {}
def pair(g, tag, side, i, k, kind, state, title): suite(g, tag, side, i, k, kind); STATE[g, tag, side, i, k] = state; TITLE[g, tag, side, i, k] = title
def knock(g, tag, side, i, k, at_=5.6): KNOCKS[g, tag, side, i, i + 1, k] = at_  # between the modules i and i + 1
pair(M, "a", "b", 1, 0, "plain", "b", "store of the hall"); pair(M, "b", "b", 1, 0, "plain", "h", "room beside the bicycles")
pair(W, "a", "b", 3, 1, "plain", "h", "beside the burst pipe"); knock(W, "a", "b", 2, 1)
pair(M, "a", "b", 1, 1, "plain", "l", "the two who never left"); pair(E, "a", "b", 1, 1, "plain", "h", "the wounded man")
pair(W, "a", "f", 2, 2, "plain", "b", "guard room"); pair(W, "a", "f", 3, 2, "plain", "h", "room with the hole"); knock(W, "a", "f", 2, 2)
pair(M, "a", "f", 1, 2, "plain", "b", "stripped pair"); pair(E, "a", "b", 1, 2, "plain", "h", "half packed")
pair(W, "a", "b", 3, 3, "plain", "b", "beside the builders"); knock(W, "a", "b", 2, 3); pair(M, "b", "f", 1, 3, "plain", "h", "room over the lawn"); pair(E, "a", "b", 1, 3, "plain", "b", "the clerk")
pair(W, "a", "b", 3, 4, "hole", "h", "first wall, second wall"); pair(W, "a", "b", 4, 4, "plain", "h", "third wall"); knock(W, "a", "b", 2, 4); knock(W, "a", "b", 3, 4)
pair(M, "a", "b", 1, 4, "plain", "h", "the captain"); pair(E, "b", "b", 1, 4, "plain", "b", "wash room of the eight")
