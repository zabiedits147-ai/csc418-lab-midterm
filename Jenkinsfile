pipeline {
    agent { label 'fa23-bse-051-linux' }

    environment {
        RECEIVER_URL = 'http://host.docker.internal:5001/report'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Environment Check') {
            steps {
                sh '''
                    echo "Job Name: $JOB_NAME"
                    echo "Build Number: $BUILD_NUMBER"
                    echo "Agent Name: $NODE_NAME"
                    python3 --version
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh '''
                    python3 -m venv .venv
                    . .venv/bin/activate
                    pip install --upgrade pip
                    pip install -r requirements.txt
                '''
            }
        }

        stage('Test') {
            steps {
                catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
                    sh '''
                        . .venv/bin/activate
                        pytest -v --junitxml=results.xml
                    '''
                }
            }
        }

        stage('Generate Report') {
            steps {
                sh '''
                    . .venv/bin/activate
                    python3 - << 'EOF'
import json, os, xml.etree.ElementTree as ET
from datetime import datetime, timezone

tests = []
if os.path.exists("results.xml"):
    root = ET.parse("results.xml").getroot()
    for case in root.iter("testcase"):
        prob = case.find("failure")
        if prob is None:
            prob = case.find("error")
        if prob is not None:
            tests.append({
                "name": case.get("name"),
                "result": "failed",
                "failure_message": (prob.get("message") or "").strip()
            })
        else:
            tests.append({"name": case.get("name"), "result": "passed"})

failed = sum(1 for t in tests if t["result"] == "failed")
passed = sum(1 for t in tests if t["result"] == "passed")
report = {
    "job_name": os.environ.get("JOB_NAME", ""),
    "build_number": os.environ.get("BUILD_NUMBER", ""),
    "agent_name": os.environ.get("NODE_NAME", ""),
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "tests": tests,
    "summary": {"total": len(tests), "passed": passed, "failed": failed},
    "overall_status": "failed" if failed > 0 or len(tests) == 0 else "passed"
}
with open("test-report.json", "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print(json.dumps(report, indent=2))
EOF
                '''
            }
        }

        stage('Archive Artifacts') {
            steps {
                archiveArtifacts artifacts: 'results.xml, test-report.json', allowEmptyArchive: true
            }
        }

        stage('Send Report') {
            steps {
                sh '''
                    curl -f -X POST -H "Content-Type: application/json" --data @test-report.json "$RECEIVER_URL"
                '''
            }
        }
    }
}
