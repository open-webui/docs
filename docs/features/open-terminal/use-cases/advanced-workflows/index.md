---
sidebar_position: 0
title: "Advanced Workflows"
description: "Multi-step Open Terminal workflows paired with reusable Skills for data reports, database queries, document diffs, code review and more."
---

# Advanced Workflows with Skills

These workflows pair Open Terminal's shell, file and preview tools with reusable [Skills](/features/workspace/skills) to automate multi-step tasks in Open WebUI. Each guide includes a ready-to-paste skill so the model follows a consistent procedure every time you run the task.

To learn how to create, attach, trigger and share skills in your workspace, see the [Skills guide](/features/workspace/skills).

## Workflow Library

<CardGrid cols={2}>

<FeatureCard
  title="Data Reports"
  description="Turn raw CSV spreadsheets into formatted PDF reports with charts."
  href="/features/open-terminal/use-cases/advanced-workflows/data-reports"
  icon="bar-chart"
/>

<FeatureCard
  title="Database Analysis"
  description="Connect to PostgreSQL, MySQL or SQLite, run queries and summarize findings."
  href="/features/open-terminal/use-cases/advanced-workflows/database-analysis"
  icon="database"
/>

<FeatureCard
  title="Research Assistant"
  description="Gather web sources and compile structured briefings."
  href="/features/open-terminal/use-cases/advanced-workflows/research-assistant"
  icon="search"
/>

<FeatureCard
  title="Email Processing"
  description="Extract action items, owners and deadlines from .eml files."
  href="/features/open-terminal/use-cases/advanced-workflows/email-processing"
  icon="message"
/>

<FeatureCard
  title="Document Comparison"
  description="Compare two versions of a contract or proposal and highlight changes."
  href="/features/open-terminal/use-cases/advanced-workflows/document-comparison"
  icon="file-text"
/>

<FeatureCard
  title="Finance Dashboard"
  description="Analyze bank statements and chart spending categories."
  href="/features/open-terminal/use-cases/advanced-workflows/finance-dashboard"
  icon="chart"
/>

<FeatureCard
  title="Image Processing"
  description="Batch resize, watermark and convert images in a folder."
  href="/features/open-terminal/use-cases/advanced-workflows/image-processing"
  icon="image"
/>

<FeatureCard
  title="Competitive Analysis"
  description="Collect competitor pricing and build structured comparison tables."
  href="/features/open-terminal/use-cases/advanced-workflows/competitive-analysis"
  icon="globe"
/>

<FeatureCard
  title="App Builder"
  description="Scaffold and preview a working web application from a plain description."
  href="/features/open-terminal/use-cases/advanced-workflows/app-builder"
  icon="layout"
/>

<FeatureCard
  title="Code Review"
  description="Inspect code changes for security, performance and style issues."
  href="/features/open-terminal/use-cases/advanced-workflows/code-review"
  icon="code"
/>

</CardGrid>

## Tips for Writing Great Skills

- **Keep instructions specific** Name exact steps ("read the file, count rows, check missing values and compute averages per category") over vague prompts ("analyze the data").
- **Number your steps** Models follow ordered checklists more reliably than long paragraphs.
- **State the expected output** Specify the deliverable format, such as a PDF with a title page and three sections or a PNG chart saved to disk.
- **Test and refine** Run the skill on a real file and tighten any step the model skips or misinterprets.
- **Combine with Open Terminal tools** Chain file reading, Python or shell execution, web previews and the file browser so the model produces finished files you can inspect and download directly.
