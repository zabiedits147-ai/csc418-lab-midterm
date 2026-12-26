pipeline {
    agent { label 'fa23-bse-051-linux' }

    environment {
        IMAGE_NAME           = "csc418-portal"
        DOCKERHUB_REPO       = "muzammilzaman1477/csc418-portal"
        COMPOSE_PROJECT_NAME = "csc418-lab-midterm"
    }

    stages {
        stage('Check Docker') {
            steps {
                sh 'docker version'
                sh 'docker compose version'
            }
        }

        stage('Build') {
            steps {
                script {
                    env.GIT_SHA   = sh(script: "git rev-parse --short HEAD", returnStdout: true).trim()
                    env.IMAGE_TAG = "${env.GIT_SHA}"
                }
                sh "docker build -t ${IMAGE_NAME}:${IMAGE_TAG} -t ${DOCKERHUB_REPO}:${IMAGE_TAG} ."
            }
        }

        stage('Test with Docker') {
            steps {
                sh '''
                    mkdir -p reports
                    set +e
                    docker run --name test-docker-${BUILD_NUMBER} \
                      -e JEST_JUNIT_OUTPUT_DIR=/tmp \
                      -e JEST_JUNIT_OUTPUT_NAME=junit-docker.xml \
                      ${IMAGE_NAME}:${IMAGE_TAG} \
                      npx jest --verbose --reporters=default --reporters=jest-junit
                    TEST_EXIT=$?
                    set -e
                    docker cp test-docker-${BUILD_NUMBER}:/tmp/junit-docker.xml reports/junit-docker.xml || true
                    exit $TEST_EXIT
                '''
            }
        }

        stage('Test with Compose') {
            steps {
                sh '''
                    mkdir -p reports
                    set +e
                    IMAGE_NAME=${IMAGE_NAME} IMAGE_TAG=${IMAGE_TAG} \
                      docker compose run --name test-compose-${BUILD_NUMBER} tests
                    TEST_EXIT=$?
                    set -e
                    docker cp test-compose-${BUILD_NUMBER}:/tmp/junit-compose.xml reports/junit-compose.xml || true
                    exit $TEST_EXIT
                '''
            }
        }

        stage('Push to Docker Hub') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-creds', usernameVariable: 'DOCKER_USER', passwordVariable: 'DOCKER_PASS')]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                        docker push ${DOCKERHUB_REPO}:${IMAGE_TAG}
                        docker logout
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                sh "IMAGE_NAME=${IMAGE_NAME} IMAGE_TAG=${IMAGE_TAG} docker compose up -d portal"
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    echo "Waiting for assignment-portal to become healthy..."
                    for i in $(seq 1 12); do
                        STATUS=$(docker inspect --format='{{.State.Health.Status}}' assignment-portal 2>/dev/null || echo "starting")
                        echo "Attempt $i: status=$STATUS"
                        if [ "$STATUS" = "healthy" ]; then
                            curl -f http://host.docker.internal:5000/ > /dev/null
                            echo "Portal is healthy and responding to HTTP requests!"
                            exit 0
                        fi
                        sleep 5
                    done
                    echo "ERROR: Portal failed health check!"
                    exit 1
                '''
            }
        }
    }

    post {
        always {
            junit allowEmptyResults: true, testResults: 'reports/*.xml'
            sh "docker rm -f test-docker-${BUILD_NUMBER} test-compose-${BUILD_NUMBER} || true"
        }
    }
}