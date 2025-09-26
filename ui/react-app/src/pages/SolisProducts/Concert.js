import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  DataTable,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  TableContainer,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch
} from "@carbon/react";
import "../index.scss";

// const mockData = require('./mockData.js');

const ConcertManager = () => {
  const cves = useSelector((state) => state.cves);
  // const cves = mockData;
  const headers = [
    { key: "cve", header: "CVE" },
    { key: "severity", header: "Severity" },
    { key: "riskScore", header: "Risk Score" },
    { key: "actions", header: "Description" }
  ];

  const rows = cves.map((cve) => ({
    id: cve.id,
    cve: cve.cve,
    riskScore: cve.riskScore,
    severity: cve.severity,
  }));

  return (
    <>
      <a
        href="/homepage"
        style={{
          marginLeft: "25px",
          marginTop: '10px',
          display: "inline-block",
          marginBottom: "10px"
        }}
      >Home /</a>
      <TableContainer
        title="Vulnerabilities via IBM Concert"
        description="This table displays all CVEs for the selected application."
        style={{ marginLeft: "40px",  marginRight: "25px", marginTop: "25px" }}
      >
        <div>
          <TableToolbar>
            <TableToolbarContent>
              <TableToolbarSearch onChange={() => {}} />
            </TableToolbarContent>
          </TableToolbar>
          <DataTable rows={rows} headers={headers}>
            {({
              rows,
              headers,
              getHeaderProps,
              getRowProps,
              getTableProps
            }) => (
              <Table {...getTableProps()}>
                <TableHead>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHeader {...getHeaderProps({ header })}>
                        {header.header}
                      </TableHeader>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow {...getRowProps({ row })}>
                      {row.cells.map((cell) => (
                        <TableCell key={cell.id}>{cell.value}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DataTable>
        </div>
      </TableContainer>
    </>
  );
};

export default ConcertManager;
