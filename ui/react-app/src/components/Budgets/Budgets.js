// react-app/sc/Budgets/Budgets.js

import React, { useEffect, useState } from "react";
import { Dropdown } from "@carbon/react";
import { SimpleBarChart } from "@carbon/charts-react";
import "@carbon/charts/styles.css";
import federationService from "../../services/solisService";
import { budgetQuery, defaultVariables } from "./queries";
import "./Budgets.scss";
import { json } from "d3";

const Budgets = () => {
  const [allBudgets, setAllBudgets] = useState([]);
  const [selectedBudget, setSelectedBudget] = useState("Demo");
  const [chartData, setChartData] = useState([]);
  const [chartOptions, setChartOptions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBudgets = async () => {
      try {
        setLoading(true);
        console.log("Executing GraphQL query to fetch all budgets");

        const response = await federationService.executeGraphQL({
          query: budgetQuery,
          variables: defaultVariables
        });

        if (
          response &&
          response.data &&
          response.data.apptio_budgets &&
          response.data.apptio_budgets.result
        ) {
          const budgets = response.data.apptio_budgets.result;
          setAllBudgets(budgets);

          if (budgets.length > 0) {
            const defaultBudget =
              budgets.find((b) => b.name === "Demo Budget Amortized") || budgets[0];
            setSelectedBudget(defaultBudget.name);
            updateChartData(defaultBudget);
          }

        } else {
          setError("Invalid data structure received from API. data:");
        }

        setLoading(false);
      } catch (err) {
        console.error("Error in Budgets:", err);
        setError(err.message || "Failed to fetch budget data");
        setLoading(false);
      }
    };

    fetchBudgets();
  }, []);

  // Helper function to update chart data for Carbon charts
  const updateChartData = (budgetData) => {
    if (!budgetData || !budgetData.months) {
      setChartData([]);
      return;
    }

    // Sort months chronologically
    const sortedMonths = [...budgetData.months].sort(
      (a, b) => new Date(a.month) - new Date(b.month)
    );
    const monthsToShow = sortedMonths.slice(0, 12);

    // Format the data for Carbon charts
    const formattedData = monthsToShow.map((month) => {
      // Format YYYY-MM to MMM YYYY (ex. 2024-01 to Jan 2024)
      const [year, monthNum] = month.month.split("-");
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec"
      ];
      const monthName = monthNames[parseInt(monthNum, 10) - 1];
      const formattedDate = `${monthName} ${year}`;

      return {
        group: "Budget",
        date: formattedDate,
        value: month.threshold
      };
    });

    setChartData(formattedData);

    // Set chart options based on the budget basis
    const basis = budgetData.basis || "cash";
    const chartColor = basis === "cash" ? "green" : "blue";

    setChartOptions({
      title: `${budgetData.name} (${basis})`,
      height: "400px",
      axes: {
        bottom: {
          title: "Month",
          mapsTo: "date",
          scaleType: "labels"
        },
        left: {
          title: "Budget Value",
          mapsTo: "value",
          scaleType: "linear"
        }
      },
      color: {
        scale: {
          Budget: chartColor
        }
      },
      toolbar: {
        enabled: false
      },
      legend: {
        enabled: false
      },
      tooltip: {
        enabled: true
      },
      animations: true,
      height: "400px"
    });
  };

  const handleBudgetChange = (selectedItem) => {
    setSelectedBudget(selectedItem.id);
    const budgetData = allBudgets.find(
      (budget) => budget.name === selectedItem.id
    );
    if (budgetData) {
      updateChartData(budgetData);
    }
  };

  // Convert budget data to dropdown options
  const budgetOptions = allBudgets.map((budget) => ({
    id: budget.name,
    text: budget.name
  }));

  if (loading) {
    return <div>Loading budget data from Apptio...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  if (allBudgets.length === 0) {
    return <div>No budget data available.</div>;
  }

  return (
    <div className="budgets-container">
      <div style={{ marginBottom: "16px" }}>
        <Dropdown
          id="budget-selector"
          titleText="Select Budget"
          label="Select a budget"
          items={budgetOptions}
          itemToString={(item) => (item ? item.text : "")}
          selectedItem={budgetOptions.find(
            (option) => option.id === selectedBudget
          )}
          onChange={({ selectedItem }) => handleBudgetChange(selectedItem)}
        />
      </div>

      {chartData.length > 0 ? (
        <div className="budget-chart-container">
          <SimpleBarChart data={chartData} options={chartOptions} />
        </div>
      ) : (
        <div>Select a budget to view data</div>
      )}
    </div>
  );
};

export default Budgets;
