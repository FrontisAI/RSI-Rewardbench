# Sources and attribution

FrontisAI adapted tasks and candidate runs from 31 benchmarks into 576 pairwise judgments. Each row in [index.jsonl](index.jsonl) links a pair ID to the source name below. The inputs include selected tasks, candidate programs, descriptions, comparison rules and supporting files. FrontisAI selected and reorganized these materials, wrote comparison prompts and derived labels from observed results.

Cite **FrontisAI, RSI-Rewardbench v1.0 (2026)** and link to [the release](https://github.com/FrontisAI/RSI-Rewardbench/releases/tag/dataset-v1.0). When using individual tasks or reporting a source-specific result, credit the relevant upstream projects and follow their citation instructions. Retain all applicable copyright and attribution notices when redistributing material. A paper citation alone does not grant redistribution rights.

The collection uses [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/). The terms column describes the linked repository or dataset card at release time. A code license can exclude datasets, model assets, third-party dependencies and generated content. **AIRS-Bench and MLGym have noncommercial terms.** For sources without a verified blanket license, consult the authors before reuse beyond applicable permissions. Read the [license texts and notices](THIRD_PARTY_NOTICES.txt) and the notices inside each workspace.

| Source | Pairs | Upstream terms | Material and related sources |
| --- | ---: | --- | --- |
| [AABench](https://github.com/Einsia/AI4AI-Bench) | 61 | [Apache-2.0](https://github.com/Einsia/AI4AI-Bench/blob/main/LICENSE) | AI4AI-Bench (shown as AI4AIbench). Task-specific training pools, model metadata, and vendored projects retain separate terms. See [UltraFeedback](https://huggingface.co/datasets/openbmb/UltraFeedback) and [RewardBench](https://huggingface.co/datasets/allenai/reward-bench). |
| [AIRS-Bench](https://github.com/facebookresearch/airs-bench) | 3 | [CC BY-NC 4.0](https://github.com/facebookresearch/airs-bench/blob/main/LICENSE) | Includes forecasting and rating tasks. See the bundled Chronos notice where present. |
| [ALE EvoTrace](https://github.com/SakanaAI/ALE-Bench) | 2 | [Apache-2.0](https://github.com/SakanaAI/ALE-Bench/blob/main/LICENSE) | ALE-Bench, AtCoder Heuristic Contest 025, EvoTrace runs. |
| [AgentBattler](https://huggingface.co/datasets/techfren/agentbattler-bench) | 1 | Check source terms | Chess match policies. |
| [AgenticRL-Bench](https://github.com/eigent-ai/agenticrl-bench) | 13 | Check source terms | Initial RL data and reference environments. Frameworks, model tokenizers and dataset components retain their own terms. |
| [AlgoPerf](https://github.com/mlcommons/submissions_algorithms) | 8 | [Apache-2.0](https://github.com/mlcommons/submissions_algorithms/blob/main/LICENSE.md) | MLCommons AlgoPerf submissions and workload implementations. |
| [AlgoTune](https://github.com/oripress/AlgoTune) | 7 | [MIT](https://github.com/oripress/AlgoTune/blob/main/LICENSE) | Algorithm optimization tasks. |
| [AutoResearchExam](https://huggingface.co/datasets/bespokelabs/AutoResearchExam) | 26 | [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) | Includes task-specific examples and arrays. |
| [CodeClash](https://github.com/CodeClash-ai/CodeClash) | 3 | [MIT](https://github.com/CodeClash-ai/CodeClash/blob/main/LICENSE) | Game policies, including snake and Halite. |
| [DeepRSI](https://www.deeprsi.com/) | 7 | Check source terms | Chess language model training tasks. |
| [EoH](https://github.com/FeiLiu36/EoH) | 23 | [MIT](https://github.com/FeiLiu36/EoH/blob/main/LICENSE) | Evolution of Heuristics, adapted to pairwise comparisons. |
| [FastKernels](https://github.com/Snowflake-AI-Research/fastkernels) | 11 | [Apache-2.0](https://github.com/Snowflake-AI-Research/fastkernels/blob/main/LICENSE) | Production kernel tasks. |
| [Finch](https://huggingface.co/datasets/minnesotanlp/Finch-Collection) | 12 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | AtCoder Heuristic Contest solutions and problem instances. |
| [FlashInfer-Bench](https://github.com/flashinfer-ai/flashinfer-bench) | 7 | [Apache-2.0](https://github.com/flashinfer-ai/flashinfer-bench/blob/main/LICENCE) | See also [FlashInfer Trace](https://huggingface.co/datasets/flashinfer-ai/flashinfer-trace). |
| [FrontierCS2](https://huggingface.co/datasets/FrontierCS2/FrontierCS-2-runs) | 2 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [FrontierCS 2](https://frontier-cs.org/task/) tasks. |
| [FrontierOR](https://huggingface.co/datasets/frontieror/FrontierOR) | 1 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Assembly line balancing. Also see [SmartOR/FrontierOR](https://huggingface.co/datasets/SmartOR/FrontierOR). |
| [HPO-RL-Bench](https://github.com/machinelearningnuremberg/HPO-RL-Bench) | 2 | Check source terms | Reinforcement learning hyperparameter optimization. |
| [KernelBench](https://github.com/ScalingIntelligence/KernelBench) | 58 | [MIT (code)](https://github.com/ScalingIntelligence/KernelBench/blob/main/LICENSE) | Kernel workloads and measured implementations. |
| [MLAgentBench](https://github.com/snap-stanford/MLAgentBench) | 53 | [MIT](https://github.com/snap-stanford/MLAgentBench/blob/main/LICENSE) | See also the [public run collection](https://github.com/q-hwang/MLAgentBench_logs). |
| [MLE-Bench](https://github.com/openai/mle-bench) | 90 | [MIT (code)](https://github.com/openai/mle-bench/blob/main/LICENSE) | The original competitions have their own rules. No general rights to Kaggle competition data are granted. |
| [MLGym](https://github.com/facebookresearch/MLGym) | 22 | [CC BY-NC 4.0](https://github.com/facebookresearch/MLGym/blob/main/LICENSE) | Task descriptions, implementations and selected tabular inputs. |
| [MLSBench](https://github.com/Imbernoulli/MLS-Bench) | 26 | Check source terms | Machine learning science tasks. |
| [NatureBench](https://github.com/FrontisAI/NatureBench) | 15 | [MIT (original work)](https://github.com/FrontisAI/NatureBench/blob/main/LICENSE) | Published research reproduction tasks. |
| [Parameter Golf](https://github.com/openai/parameter-golf) | 1 | [MIT](https://github.com/openai/parameter-golf/blob/main/LICENSE) | Size-constrained language modeling. |
| [PostTrainBench](https://github.com/aisa-group/PostTrainBench) | 44 | [MIT](https://github.com/aisa-group/PostTrainBench/blob/main/LICENSE) | [Trajectory archive](https://huggingface.co/datasets/aisa-group/PostTrainBench-Trajectories) and [post-training traces](https://huggingface.co/datasets/smolagents/post-train-bench-traces). |
| [RSI-Exam](https://github.com/aiming-lab/RSI-Exam) | 22 | [MIT](https://github.com/aiming-lab/RSI-Exam/blob/main/LICENSE) | Executable research tasks. |
| [RSIBench Harness](https://harness-rsibench.com/) | 2 | Check source terms | Agent control and continuation. Source snapshot credited to Weicheng-Gu1/rsibench-data. |
| [RevengeBench Targets](https://github.com/bethgelab/revenge-bench) | 2 | [MIT](https://github.com/bethgelab/revenge-bench/blob/main/LICENSE) | Target policies for Halite and snake. |
| [Terminal-Bench Science](https://github.com/harbor-framework/terminal-bench-science) | 30 | [Apache-2.0](https://github.com/harbor-framework/terminal-bench-science/blob/main/LICENSE) | Science 0.1. Research data, videos and libraries have task-specific terms. |
| [TritonBench](https://github.com/thunlp/TritonBench) | 1 | [Apache-2.0](https://github.com/thunlp/TritonBench/blob/main/LICENSE) | TritonBench-T operator task. |
| [nanoGPT](https://github.com/KellerJordan/modded-nanogpt) | 21 | [MIT](https://github.com/KellerJordan/modded-nanogpt/blob/master/LICENSE) | Speedrun variants of [nanoGPT](https://github.com/karpathy/nanoGPT). |

## NatureBench source papers

The article identifier in each NatureBench pair ID maps to the original paper below. Consult the corresponding task for the terms of each dataset.

- [s41592-024-02191-z](https://doi.org/10.1038/s41592-024-02191-z)
- [s41592-024-02316-4](https://doi.org/10.1038/s41592-024-02316-4)
- [s41592-025-02893-y](https://doi.org/10.1038/s41592-025-02893-y)
- [s41592-025-02926-6](https://doi.org/10.1038/s41592-025-02926-6)
- [s42256-022-00501-8](https://doi.org/10.1038/s42256-022-00501-8)
- [s42256-022-00541-0](https://doi.org/10.1038/s42256-022-00541-0)
- [s42256-023-00639-z](https://doi.org/10.1038/s42256-023-00639-z)
- [s42256-025-01002-0](https://doi.org/10.1038/s42256-025-01002-0)
- [s43588-024-00689-2](https://doi.org/10.1038/s43588-024-00689-2)
- [s43588-025-00903-9](https://doi.org/10.1038/s43588-025-00903-9)
