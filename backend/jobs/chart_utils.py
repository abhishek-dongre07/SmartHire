import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
from io import BytesIO
from threading import Lock
from .analytics_utils import generate_analytics

chart_lock = Lock()


def generate_analytics_chart():

    data = generate_analytics()

    with chart_lock:

        fig, axes = plt.subplots(1, 3, figsize=(15, 5))

        charts = [
            (
                data["job_types"],
                "Job Types",
                "#2563eb"
            ),
            (
                data["job_locations"],
                "Job Locations",
                "#7c3aed"
            ),
            (
                data["application_status"],
                "Application Status",
                "#16a34a"
            )
        ]

        try:
            for ax, (values, title, color) in zip(axes, charts):

                ax.set_title(title, fontweight="bold")

                if values:
                    ax.bar(
                        list(values.keys()),
                        list(values.values()),
                        color=color
                    )

                    ax.tick_params(axis="x", rotation=25)
                    ax.set_ylabel("Count")
                    ax.yaxis.get_major_locator().set_params(
                        integer=True
                    )

                else:
                    ax.text(
                        0.5, 0.5,
                        "No data available",
                        ha="center",
                        va="center"
                    )

            fig.suptitle(
                "SmartHire Recruitment Analytics",
                fontsize=18,
                fontweight="bold"
            )

            fig.tight_layout()

            buffer = BytesIO()

            fig.savefig(
                buffer,
                format="png",
                dpi=150,
                bbox_inches="tight"
            )

            buffer.seek(0)

            return buffer

        finally:
            plt.close(fig)