---
id: p3-aws-map
phase: phase-2
topic: aws
title: "AWS: the six services you'll actually use"
minutes: 5
links:
  - { title: "AWS Skill Builder", url: "https://aws.amazon.com/training/digital/" }
  - { title: "AWS: Security best practices in IAM", url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html" }
relatedCards: [p3-aws-002, p3-aws-006, p3-aws-012]
---

AWS has hundreds of services. Running an AI email responder needs about six. AWS is optional here: learn it when a project needs it. Learn those well, and the rest are look-ups.

## The map

| Need | Service | Plain English |
| --- | --- | --- |
| Who can do what | **IAM** | Users, roles and permission policies |
| Run code on an event | **Lambda** | A function that runs when something happens |
| Store files | **S3** | Buckets of files: emails, attachments, exports |
| Line up work | **SQS** | A queue that retries and holds failures |
| See what happened | **CloudWatch** | Logs, metrics and alarms |
| Keep secrets | **Secrets Manager** | API keys and passwords, read at runtime |

## How the responder fits together

1. A borrower email arrives and is saved to S3; a message goes onto an SQS queue.
2. A Lambda picks it up, pulls the right policy chunks, calls the model, and saves a draft for the specialist to review.
3. If a step fails, SQS retries it. After a few failures it moves to a dead-letter queue for a person to look at.
4. Every step logs to CloudWatch, and an alarm emails you when errors spike.

## IAM: the part that trips everyone up

- Never use the **root user** for daily work. Turn on MFA and put it away.
- Give each Lambda its own **role** with **least privilege**: read this bucket, read that secret, nothing more.
- When something fails with "AccessDenied," the error names the missing action. Add exactly that, not `*`.

## Don't get a surprise bill

On day one, create a **budget** with an email alert at a small amount. Tag resources by project, and delete experiments when you're done.

## Click first, then code it

Build the first version in the console to learn what the pieces are. Then capture it as infrastructure as code (CloudFormation, CDK or Terraform) so it's reviewable, repeatable, and lives in Git with the app.
