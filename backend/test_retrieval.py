import unittest
from unittest.mock import Mock
from retrieval import search, lexical, extract


class Fusion(unittest.TestCase):
    def test_scripts(self):
        for word in ("तमिल", "தமிழ்", "اردو", "Madrid"):
            self.assertEqual(lexical(word, {"1": word, "2":"other"}), ["1"])

    def test_scope_and_rank(self):
        db, model = Mock(), Mock()
        db.get.return_value = dict(ids=["a","b","c"], documents=["book","book store","private"],
                                   metadatas=[dict(documentId=i) for i in ("1","1","2")])
        db.query.return_value = dict(ids=[["c","b"]], distances=[[0,.3]])
        hits = search(db,model,"book","1")
        self.assertEqual([h["chunkId"] for h in hits], ["b","a"])
        self.assertIn("[1] book store", extract("book",hits))
        self.assertEqual(db.query.call_args.kwargs["where"], {"documentId":"1"})

    def test_empty(self):
        self.assertEqual(search(None,None,"?"), [])
