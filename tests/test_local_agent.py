import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import local_agent as A

class AgentTests(unittest.TestCase):
    def setUp(self):
        self.hash=A.serial_hash("50:4F:00:AB:CD:EF")
    def test_identity(self):
        ll={"LL":{"Code":200,"control":"dev/cfg/api","value":{"version":"15.0.1","snr":"504F00ABCDEF"}}}
        self.assertEqual(A.parse_identity(json.dumps(ll)),self.hash)
        ll["LL"]["value"]="{ 'version': '15.0.1', 'snr': '504F00ABCDEF' }"
        self.assertEqual(A.parse_identity(json.dumps(ll)),self.hash)
        ll["LL"]["control"]="wrong"
        self.assertIsNone(A.parse_identity(json.dumps(ll)))
    def test_scope(self):
        self.assertEqual(A.validate_target("192.168.1.1",80,self.hash),"192.168.1.1")
        for host in ("8.8.8.8","127.0.0.1","localhost","169.254.1.1","::1"):
            with self.assertRaises(ValueError): A.validate_target(host,80,self.hash)
    def test_export_isolation(self):
        with tempfile.TemporaryDirectory() as d:
            db=A.connect(Path(d)/"local.sqlite")
            A.store(db,self.hash,"s",1000,"response",5)
            A.store(db,"b"*64,"s",1001,"unverified")
            self.assertEqual(len(A.export(db,self.hash)["observations"]),1)
            db.close()
    def test_no_redirect_or_credentials(self):
        with patch("local_agent.http.client.HTTPConnection") as c:
            conn=c.return_value; conn.getresponse.return_value.status=302
            self.assertEqual(A.probe("192.168.1.1",80,self.hash),("unverified",None))
            conn.request.assert_called_once_with("GET","/jdev/cfg/api",headers={"Accept":"application/json","Connection":"close"})
    def test_wrong_identity(self):
        with patch("local_agent.http.client.HTTPConnection") as c:
            res=c.return_value.getresponse.return_value;res.status=200
            res.read.return_value=json.dumps({"LL":{"Code":200,"control":"dev/cfg/api","value":{"version":"15.0","snr":"AAAAAAAAAAAA"}}}).encode()
            self.assertEqual(A.probe("192.168.1.1",80,self.hash),("identity-mismatch",None))

if __name__=="__main__": unittest.main()
